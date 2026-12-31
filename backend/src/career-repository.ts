// 진로 표(scripts/careernet/schema.mysql.sql)를 읽는 SQL.
import type { Pool, RowDataPacket } from "mysql2/promise";
import type { Career } from "../../src/types.ts";
import { type RankedCareer, toCareer, toDetail } from "./careers.ts";
import { sample } from "./sample.ts";

const KEEP = 60_000;

export function careerRepository(db: Pool) {
  let cached: Promise<RankedCareer[]> | undefined, until = 0;

  async function load(): Promise<RankedCareer[]> {
    const [rows] = await db.query<RowDataPacket[]>(`
      SELECT c.id, c.type, c.name, c.summary, f.name AS field, c.detail->'$.themes' AS themes, c.detail->>'$.school' AS school,
             c.detail->>'$.list.aptit_name' AS aptitude,
             COALESCE(c.detail->>'$.list.views', (SELECT COUNT(*) FROM career_relations r WHERE r.major_id = c.id)) AS popularity,
             EXISTS (SELECT 1 FROM program_careers p WHERE p.career_id = c.id) AS has_program,
             (SELECT JSON_ARRAYAGG(JSON_OBJECT('trait', t.trait, 'weight', t.weight)) FROM career_traits t WHERE t.career_id = c.id) AS traits
      FROM careers c LEFT JOIN career_fields f ON f.id = c.field_id ORDER BY c.name, c.id`);
    // 커리어넷 자료를 아직 받지 않은 컴퓨터에서는 지어낸 예시로 화면을 채운다.
    return rows.length ? rows.map(toCareer) : sample.careers;
  }

  return {
    /** 1,100여 건의 큰 JSON 을 읽는 조회라 1분 동안 결과를 다시 쓴다. */
    list() {
      if (!cached || Date.now() > until) {
        until = Date.now() + KEEP;
        cached = load();
        cached.catch(() => { cached = undefined; });
      }
      return cached;
    },

    async find(id: string): Promise<Career | null> {
      const all = await this.list();
      const career = all.find(c => c.id === id);
      if (!career || all === sample.careers) return career ?? null;
      const [rows] = await db.execute<RowDataPacket[]>("SELECT type, summary, detail, DATE_FORMAT(checked_at, '%Y-%m-%d') AS checked_at FROM careers WHERE id = ?", [id]);
      if (!rows[0]) return null;
      const [mine, other] = career.kind === "job" ? ["job_id", "major_id"] : ["major_id", "job_id"];
      const [[links], [shared]] = await Promise.all([
        db.execute<RowDataPacket[]>(`SELECT ${other} AS id FROM career_relations WHERE ${mine} = ?`, [id]),
        db.execute<RowDataPacket[]>(`SELECT b.${mine} AS id, COUNT(*) AS n FROM career_relations a JOIN career_relations b ON b.${other} = a.${other} AND b.${mine} <> a.${mine} WHERE a.${mine} = ? GROUP BY b.${mine}`, [id]),
      ]);
      const popular = (a: RankedCareer, b: RankedCareer) => b.popularity! - a.popularity!;
      const linked = new Set(links.map(r => String(r.id)));
      // 비슷한 진로: 관련 학과(직업)를 많이 나눠 갖는 것. 직업은 같은 직업군이 먼저다.
      const common = new Map(shared.map(r => [String(r.id), Number(r.n)]));
      const near = (c: RankedCareer) => (career.group && c.group === career.group ? 1000 : 0) + (common.get(c.id) ?? 0);
      return {
        ...toPublic(career), ...toDetail(rows[0]),
        related: all.filter(c => linked.has(c.id)).sort(popular).slice(0, 8).map(c => c.id),
        similar: all.filter(c => c.kind === career.kind && c.id !== id && near(c)).sort((a, b) => near(b) - near(a) || popular(a, b)).slice(0, 5).map(c => c.id),
      };
    },
  };
}
export type CareerRepository = ReturnType<typeof careerRepository>;

/** 화면에 보내는 값만 남긴다. */
export function toPublic({ interests, group, hasProgram, popularity, ...career }: RankedCareer): Career {
  return career;
}
