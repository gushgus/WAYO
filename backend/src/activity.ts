// 활동 기록. 테스트 답 내용은 여기에 남기지 않는다.
import type { Pool, RowDataPacket } from "mysql2/promise";
import type { SavedType } from "./member-repository.ts";

export type Action = "view" | "apply_click" | "save" | "unsave" | "test_start" | "test_complete";

export function activityRepository(db: Pool) {
  return {
    /** 새로고침이나 연속 클릭으로 같은 기록이 쌓이지 않게 1분 안의 같은 행동은 한 번만 남긴다. */
    async log(userId: number, action: Action, type: SavedType | "test", id: string) {
      // 확인과 저장을 한 문장으로 묶으면 동시에 누를 때 서로 잠글 수 있어 나눈다.
      const [same] = await db.execute<RowDataPacket[]>(
        "SELECT 1 FROM activity_logs WHERE user_id = ? AND action = ? AND target_type = ? AND target_id = ? AND created_at > CURRENT_TIMESTAMP - INTERVAL 1 MINUTE LIMIT 1", [userId, action, type, id]);
      if (same.length) return;
      await db.execute("INSERT INTO activity_logs (user_id, action, target_type, target_id) VALUES (?, ?, ?, ?)", [userId, action, type, id]);
    },
    /** 최근에 본 서로 다른 항목 5개 */
    async recent(userId: number) {
      const [rows] = await db.execute<RowDataPacket[]>(
        "SELECT target_type AS type, target_id AS id FROM activity_logs WHERE user_id = ? AND action = 'view' AND target_type IN ('careers', 'programs') GROUP BY target_type, target_id ORDER BY MAX(id) DESC LIMIT 5", [userId]);
      return rows.map(r => ({ type: r.type as SavedType, id: r.id as string }));
    },
  };
}
export type ActivityRepository = ReturnType<typeof activityRepository>;
