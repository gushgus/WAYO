// 기본 정보, 저장 목록, 프로그램의 SQL. 팀 schema.sql 의 표나 칸 이름이 다르면 여기만 고친다.
import type { Pool, RowDataPacket } from "mysql2/promise";
import { toCountry } from "./countries.ts";
import { toProgram } from "./programs.ts";

export type SavedType = "careers" | "programs";
export type ProfileInput = { grade: string; fields: string[]; worry: string };

export function memberRepository(db: Pool) {
  return {
    async profile(userId: number): Promise<ProfileInput> {
      const [[profile], [fields]] = await Promise.all([
        db.execute<RowDataPacket[]>("SELECT grade, worry FROM user_profiles WHERE user_id = ?", [userId]),
        db.execute<RowDataPacket[]>("SELECT field FROM user_fields WHERE user_id = ? ORDER BY position", [userId]),
      ]);
      return { grade: profile[0]?.grade ?? "", worry: profile[0]?.worry ?? "", fields: fields.map(f => f.field) };
    },

    async saveProfile(userId: number, p: ProfileInput) {
      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();
        await conn.execute(
          "INSERT INTO user_profiles (user_id, grade, worry) VALUES (?, ?, ?) AS new ON DUPLICATE KEY UPDATE grade = new.grade, worry = new.worry",
          [userId, p.grade, p.worry],
        );
        await conn.execute("DELETE FROM user_fields WHERE user_id = ?", [userId]);
        for (const [i, field] of p.fields.entries()) {
          await conn.execute("INSERT INTO user_fields (user_id, field, position) VALUES (?, ?, ?)", [userId, field, i]);
        }
        await conn.commit();
      } catch (e) {
        await conn.rollback();
        throw e;
      } finally {
        conn.release();
      }
    },

    async saved(userId: number) {
      const saved: Record<SavedType, string[]> = { careers: [], programs: [] };
      const [rows] = await db.execute<RowDataPacket[]>("SELECT type, item_id FROM saved_items WHERE user_id = ? AND type IN ('careers', 'programs') ORDER BY created_at DESC", [userId]);
      for (const r of rows) saved[r.type as SavedType].push(r.item_id);
      return saved;
    },
    async save(userId: number, type: SavedType, id: string) {
      await db.execute("INSERT INTO saved_items (user_id, type, item_id) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE item_id = item_id", [userId, type, id]);
    },
    async unsave(userId: number, type: SavedType, id: string) {
      await db.execute("DELETE FROM saved_items WHERE user_id = ? AND type = ? AND item_id = ?", [userId, type, id]);
    },

    /** 회원을 지우면 동의, 기본 정보, 저장 목록, 로그인 정보도 외래 키로 함께 지워진다. */
    async deleteUser(userId: number) {
      await db.execute("DELETE FROM users WHERE id = ?", [userId]);
    },

    async programs() {
      const [rows] = await db.query<RowDataPacket[]>({ sql: `SELECT o.*, d.field, d.grade_from, d.grade_to, (SELECT GROUP_CONCAT(t.tag) FROM program_env_tags t WHERE t.program_id = o.id) AS env_tags,
        (SELECT GROUP_CONCAT(p.career_id) FROM program_careers p WHERE p.program_id = o.id) AS career_ids, EXISTS (SELECT 1 FROM careers) AS has_careers FROM youth_opportunities o LEFT JOIN program_details d ON d.program_id = o.id ORDER BY o.application_deadline, o.id`, dateStrings: true });
      return rows.map(toProgram);
    },

    async countries() {
      const [rows] = await db.query<RowDataPacket[]>("SELECT * FROM country_education_comparison ORDER BY FIELD(country_code, 'KR', 'US', 'DE'), country_code");
      return rows.map(toCountry);
    },
  };
}
export type MemberRepository = ReturnType<typeof memberRepository>;
