// 로그인에 필요한 SQL 은 모두 이 파일에 있다. 팀 schema.sql 의 표나 칸 이름이 다르면 여기만 고친다.
import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import type { Consent } from "./consents.ts";
import type { GoogleUser } from "./google.ts";

export type User = { id: number; email: string; name: string; role: "user" | "admin"; needsProfile: boolean };

const USER = `SELECT u.id, u.email, u.name, u.role, p.user_id IS NULL AS needsProfile
  FROM users u LEFT JOIN user_profiles p ON p.user_id = u.id`;

export function authRepository(db: Pool) {
  const one = async (where: string, value: string | number): Promise<User | null> => {
    const [rows] = await db.execute<RowDataPacket[]>(`${USER} WHERE ${where} = ?`, [value]);
    const r = rows[0];
    return r ? { id: r.id, email: r.email, name: r.name, role: r.role, needsProfile: Boolean(r.needsProfile) } : null;
  };

  return {
    findById: (id: number) => one("u.id", id),
    findByGoogleSub: (sub: string) => one("u.google_sub", sub),

    async consents(userId: number): Promise<{ type: string; version: string }[]> {
      const [rows] = await db.execute<RowDataPacket[]>("SELECT consent_type AS type, version FROM user_consents WHERE user_id = ?", [userId]);
      return rows as { type: string; version: string }[];
    },

    /** 예전 동의 기록은 남겨 두고 새 판을 더한다. */
    async addConsents(userId: number, consents: Consent[]) {
      if (!consents.length) return;
      await db.query("INSERT INTO user_consents (user_id, consent_type, version) VALUES ? ON DUPLICATE KEY UPDATE version = VALUES(version)", [consents.map(c => [userId, c.type, c.version])]);
    },

    /** 회원과 동의 기록을 함께 저장한다. 같은 계정이 동시에 가입했으면 false. */
    async createUser(g: GoogleUser, consents: Consent[]): Promise<boolean> {
      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();
        const [r] = await conn.execute<ResultSetHeader>("INSERT INTO users (google_sub, email, name) VALUES (?, ?, ?)", [g.sub, g.email, g.name]);
        for (const c of consents) {
          await conn.execute("INSERT INTO user_consents (user_id, consent_type, version) VALUES (?, ?, ?)", [r.insertId, c.type, c.version]);
        }
        await conn.commit();
        return true;
      } catch (e) {
        await conn.rollback();
        if ((e as { code?: string }).code === "ER_DUP_ENTRY") return false;
        throw e;
      } finally {
        conn.release();
      }
    },

    async saveRefreshToken(userId: number, hash: string, days: number) {
      await db.execute("DELETE FROM refresh_tokens WHERE user_id = ? AND expires_at <= UTC_TIMESTAMP()", [userId]);
      await db.execute("INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, UTC_TIMESTAMP() + INTERVAL ? DAY)", [userId, hash, days]);
    },

    /** 토큰을 한 번만 쓰고 지운다. 동시에 두 번 와도 한쪽만 회원 번호를 받는다. */
    async takeRefreshToken(hash: string): Promise<number | null> {
      const [rows] = await db.execute<RowDataPacket[]>("SELECT user_id FROM refresh_tokens WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP()", [hash]);
      const [r] = await db.execute<ResultSetHeader>("DELETE FROM refresh_tokens WHERE token_hash = ?", [hash]);
      return rows[0] && r.affectedRows === 1 ? rows[0].user_id : null;
    },
  };
}
export type AuthRepository = ReturnType<typeof authRepository>;
