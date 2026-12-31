// 테스트 답변과 결과의 SQL.
import type { Pool, ResultSetHeader, RowDataPacket } from "mysql2/promise";
import type { Result } from "../../../src/types.ts";

export type Answers = Record<string, string>;

export function testRepository(db: Pool) {
  return {
    /** 하던 테스트가 있으면 그것을, 없으면 새로 만든다. 동시에 두 번 불러도 하나만 생기도록 회원 줄을 잠근다. */
    async open(userId: number, version: number) {
      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();
        await conn.execute("SELECT id FROM users WHERE id = ? FOR UPDATE", [userId]);
        const [rows] = await conn.execute<RowDataPacket[]>(
          "SELECT id FROM test_sessions WHERE user_id = ? AND test_version = ? AND completed_at IS NULL ORDER BY id DESC LIMIT 1", [userId, version]);
        let id = rows[0]?.id as number | undefined;
        const isNew = !id;
        if (!id) {
          const [r] = await conn.execute<ResultSetHeader>("INSERT INTO test_sessions (user_id, test_version) VALUES (?, ?)", [userId, version]);
          id = r.insertId;
        }
        await conn.commit();
        return { id, isNew };
      } catch (e) {
        await conn.rollback();
        throw e;
      } finally {
        conn.release();
      }
    },

    async current(userId: number, version: number) {
      const [rows] = await db.execute<RowDataPacket[]>(
        "SELECT id FROM test_sessions WHERE user_id = ? AND test_version = ? AND completed_at IS NULL ORDER BY id DESC LIMIT 1", [userId, version]);
      return rows[0]?.id as number | undefined;
    },

    async find(userId: number, id: number, version: number) {
      const [rows] = await db.execute<RowDataPacket[]>(
        "SELECT completed_at IS NOT NULL AS done, TIMESTAMPDIFF(SECOND, created_at, CURRENT_TIMESTAMP) AS seconds, result, DATE_FORMAT(completed_at, '%Y-%m-%dT%H:%i:%sZ') AS completed_at FROM test_sessions WHERE id = ? AND user_id = ? AND test_version = ?", [id, userId, version]);
      return rows[0] ? { done: Boolean(rows[0].done), seconds: Number(rows[0].seconds), result: rows[0].result as Result | null, completed_at: rows[0].completed_at as string | null } : null;
    },

    async answers(sessionId: number): Promise<Answers> {
      const [rows] = await db.execute<RowDataPacket[]>("SELECT question_id, answer FROM test_answers WHERE session_id = ?", [sessionId]);
      return Object.fromEntries(rows.map(r => [r.question_id, r.answer]));
    },

    async answer(sessionId: number, questionId: string, answer: string) {
      await db.execute(
        "INSERT INTO test_answers (session_id, question_id, answer) VALUES (?, ?, ?) AS new ON DUPLICATE KEY UPDATE answer = new.answer", [sessionId, questionId, answer]);
    },

    /** 이미 끝난 테스트면 처음 결과를 그대로 두고 false. */
    async complete(sessionId: number, result: Result) {
      const [r] = await db.execute<ResultSetHeader>(
        "UPDATE test_sessions SET result = ?, completed_at = UTC_TIMESTAMP() WHERE id = ? AND completed_at IS NULL", [JSON.stringify(result), sessionId]);
      return r.affectedRows > 0;
    },

    async history(userId: number, version: number) {
      const [rows] = await db.execute<RowDataPacket[]>(
        "SELECT id, result, DATE_FORMAT(completed_at, '%Y-%m-%dT%H:%i:%sZ') AS completed_at FROM test_sessions WHERE user_id = ? AND test_version = ? ORDER BY id DESC LIMIT 20", [userId, version]);
      return {
        tests: rows.filter(r => r.completed_at).map(r => ({ id: r.id as number, completed_at: r.completed_at as string, result: r.result as Result })),
        inProgress: rows.some(r => !r.completed_at),
      };
    },
  };
}
export type TestRepository = ReturnType<typeof testRepository>;
