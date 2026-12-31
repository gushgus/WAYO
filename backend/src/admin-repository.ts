// 관리자 기능의 SQL.
import type { Pool, PoolConnection, RowDataPacket } from "mysql2/promise";
import { type ProgramInput, TEXTS } from "./admin-programs.ts";
import { HttpError } from "./errors.ts";

const list = (v: string | null) => (v ?? "").split(",").map(x => x.trim()).filter(Boolean);

export function adminRepository(db: Pool) {
  async function transaction<T>(work: (conn: PoolConnection) => Promise<T>) {
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const result = await work(conn);
      await conn.commit();
      return result;
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  }

  async function read(conn: Pool | PoolConnection, id: string, lock = ""): Promise<ProgramInput | null> {
    const [rows] = await conn.query<RowDataPacket[]>({ sql: `SELECT * FROM youth_opportunities WHERE id = ? ${lock}`, dateStrings: true }, [id]);
    const r = rows[0];
    if (!r) return null;
    const [[details], [careers], [tags]] = [
      await conn.query<RowDataPacket[]>("SELECT * FROM program_details WHERE program_id = ?", [id]),
      await conn.query<RowDataPacket[]>("SELECT CAST(career_id AS CHAR) AS id FROM program_careers WHERE program_id = ? ORDER BY career_id", [id]),
      await conn.query<RowDataPacket[]>("SELECT tag FROM program_env_tags WHERE program_id = ? ORDER BY tag", [id]),
    ];
    const texts = Object.fromEntries(Object.entries(TEXTS).map(([key, [column]]) => [key, r[column]])) as Record<keyof typeof TEXTS, string>;
    return {
      ...texts, applyFrom: r.application_start, applyTo: r.application_deadline,
      field: details[0]?.field ?? "여러 분야", gradeFrom: details[0]?.grade_from ?? "중1", gradeTo: details[0]?.grade_to ?? "고3",
      interests: list(r.interest_areas), careers: careers.map(c => c.id), envTags: tags.map(t => t.tag),
    };
  }

  /** 공고 표 한 줄과 거기에 딸린 표를 함께 쓴다. 고치면 확인한 날짜도 오늘이 된다. */
  async function write(conn: PoolConnection, id: string, p: ProgramInput, today: string, isNew: boolean) {
    const row = {
      ...Object.fromEntries(Object.entries(TEXTS).map(([key, [column]]) => [column, p[key as keyof typeof TEXTS]])),
      interest_areas: p.interests.join(", "), application_start: p.applyFrom, application_deadline: p.applyTo, last_verified: today,
    };
    if (isNew) await conn.query("INSERT INTO youth_opportunities SET ?", [{ id, ...row }]);
    else await conn.query("UPDATE youth_opportunities SET ? WHERE id = ?", [row, id]);
    await conn.query(
      "INSERT INTO program_details (program_id, field, grade_from, grade_to, edited_at) VALUES (?, ?, ?, ?, UTC_TIMESTAMP()) AS new ON DUPLICATE KEY UPDATE field = new.field, grade_from = new.grade_from, grade_to = new.grade_to, edited_at = new.edited_at",
      [id, p.field, p.gradeFrom, p.gradeTo]);
    const replace = async (table: string, columns: string, where: string, rows: unknown[][]) => {
      await conn.query(`DELETE FROM ${table} WHERE program_id = ? ${where}`, [id]);
      if (rows.length) await conn.query(`INSERT INTO ${table} (${columns}) VALUES ?`, [rows]);
    };
    await replace("program_careers", "program_id, career_id", "", p.careers.map(c => [id, Number(c)]));
    await replace("program_env_tags", "program_id, tag", "", p.envTags.map(t => [id, t]));
    await replace("program_traits", "program_id, trait_type, trait", "AND trait_type = 'interest'", p.interests.map(t => [id, "interest", t]));
  }

  return {
    find: (id: string) => read(db, id),

    async create(p: ProgramInput, today: string) {
      // 동시에 등록해도 같은 번호를 받지 않게 마지막 공고 줄을 잠그고 다음 번호를 정한다. 겹치면 다시 한다.
      for (let tries = 0; ; tries++) {
        try {
          return await transaction(async conn => {
            const [rows] = await conn.query<RowDataPacket[]>("SELECT id FROM youth_opportunities WHERE id REGEXP '^P[0-9]{3}$' ORDER BY id DESC LIMIT 1 FOR UPDATE");
            const next = Number(rows[0]?.id.slice(1) ?? 0) + 1;
            if (next > 999) throw new HttpError(409, "PROGRAM_LIMIT", "프로그램 번호(P999)를 모두 썼어요");
            const id = `P${String(next).padStart(3, "0")}`;
            await write(conn, id, p, today, true);
            return id;
          });
        } catch (e) {
          if (tries >= 9 || !["ER_DUP_ENTRY", "ER_LOCK_DEADLOCK"].includes((e as { code?: string }).code ?? "")) throw e;
        }
      }
    },

    /** 읽고 고치는 사이에 다른 관리자가 바꾸지 못하게 잠근다. 없는 번호면 false. */
    update: (id: string, change: (old: ProgramInput) => ProgramInput, today: string) => transaction(async conn => {
      const old = await read(conn, id, "FOR UPDATE");
      if (!old) return false;
      await write(conn, id, change(old), today, false);
      return true;
    }),

    /** before 보다 먼저 확인한 것. 신청이 끝난 프로그램은 다시 확인할 필요가 없어 뺀다. */
    async stale(before: string, today: string) {
      const [[items], [careers]] = await Promise.all([
        db.query<RowDataPacket[]>({ sql: `SELECT 'program' AS type, id, name, last_verified AS checkedAt FROM youth_opportunities WHERE last_verified < ? AND application_deadline >= ?
          UNION ALL SELECT 'country', LOWER(country_code), country_name, last_verified FROM country_education_comparison WHERE last_verified < ? ORDER BY checkedAt, type, id`, dateStrings: true }, [before, today, before]),
        db.query<RowDataPacket[]>({ sql: "SELECT COUNT(*) AS count, MIN(checked_at) AS oldest FROM careers WHERE checked_at < ?", dateStrings: true }, [before]),
      ]);
      return { items: items as { type: "program" | "country"; id: string; name: string; checkedAt: string }[], careers: { count: Number(careers[0].count), oldest: careers[0].oldest as string | null } };
    },
  };
}
export type AdminRepository = ReturnType<typeof adminRepository>;
