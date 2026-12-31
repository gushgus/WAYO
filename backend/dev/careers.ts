// 처음 설치할 때 커리어넷 직업·전공을 받고, 예시 진로를 가리키던 자료를 진짜 진로로 옮긴다.
import { execFileSync, execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Pool, RowDataPacket } from "mysql2/promise";
import { careerRepository } from "../src/career-repository.ts";
import { memberRepository } from "../src/member-repository.ts";
import { QUESTIONS } from "../src/self-test/questions.ts";
import { testRepository } from "../src/self-test/repository.ts";
import { buildResult } from "../src/self-test/score.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));

export async function countCareers(db: Pool) {
  return (await db.query<RowDataPacket[]>("SELECT COUNT(*) AS n FROM careers"))[0][0].n as number;
}

/** 받기가 실패하면 하나도 저장되지 않으므로 다시 실행하면 된다. */
export function importCareers(key: string, mysql: { host: string; port: number; user: string; password: string; database: string }) {
  // 가져오기는 WAYO 폴더의 패키지를 쓴다.
  if (!existsSync(`${root}node_modules/mysql2`)) execSync("npm install --no-audit --no-fund", { cwd: root, stdio: ["ignore", "inherit", "inherit"] });
  execFileSync(process.execPath, ["scripts/careernet/import.mjs"], {
    cwd: root, stdio: ["ignore", "inherit", "inherit"],
    env: { ...process.env, CAREERNET_API_KEY: key, MYSQL_HOST: mysql.host, MYSQL_PORT: String(mysql.port), MYSQL_USER: mysql.user, MYSQL_PASSWORD: mysql.password, MYSQL_DATABASE: mysql.database, MYSQL_SSL: "" },
  });
}

/** 예시 진로 → 커리어넷에서 가장 가까운 이름 */
const SAME: Record<string, [type: "job" | "major", name: string]> = {
  "sw-dev": ["job", "시스템소프트웨어개발자"], "robot-eng": ["job", "로봇연구원"], "data": ["job", "빅 데이터 전문가"], "security": ["job", "정보보호전문가"],
  "app-planner": ["job", "모바일앱개발자"], "character": ["job", "캐릭터디자이너"], "editor": ["job", "편집기사"], "sound": ["job", "음향기사"],
  "counselor": ["job", "상담전문가"], "marine": ["job", "해양학연구원"], "event": ["job", "행사기획자"], "accountant": ["job", "회계사"],
  "business": ["major", "경영학과"], "robotics": ["major", "로봇공학과"], "computer": ["major", "컴퓨터공학과"], "statistics": ["major", "통계학과"],
  "media": ["major", "디지털콘텐츠학과"], "psychology": ["major", "심리학과"], "marine-bio": ["major", "해양생명과학과"],
};

/** 저장 목록과 활동 기록은 옮기고, 예시로 만든 추천은 저장해 둔 답으로 다시 만든다. 여러 번 실행해도 된다. */
export async function moveFromSamples(db: Pool) {
  for (const [old, [type, name]] of Object.entries(SAME)) {
    const [found] = await db.execute<RowDataPacket[]>("SELECT CAST(id AS CHAR) AS id FROM careers WHERE type = ? AND name = ? ORDER BY id LIMIT 1", [type, name]);
    if (!found[0]) continue;
    await db.execute("UPDATE IGNORE saved_items SET item_id = ? WHERE type = 'careers' AND item_id = ?", [found[0].id, old]);
    await db.execute("DELETE FROM saved_items WHERE type = 'careers' AND item_id = ?", [old]);
    await db.execute("UPDATE activity_logs SET target_id = ? WHERE target_type = 'careers' AND target_id = ?", [found[0].id, old]);
  }

  const tests = testRepository(db), members = memberRepository(db);
  const careers = await careerRepository(db).list();
  const [rows] = await db.query<RowDataPacket[]>("SELECT id, user_id, result FROM test_sessions WHERE result IS NOT NULL");
  for (const { id, user_id, result } of rows) {
    if (![...result.recommendations, ...result.surprise].some((r: { id: string }) => r.id in SAME)) continue;
    const answers = await tests.answers(id);
    if (QUESTIONS.some(q => !answers[q.id])) continue;
    const { recommendations, surprise } = buildResult(QUESTIONS, careers, answers, (await members.profile(user_id)).fields, 0);
    await db.execute("UPDATE test_sessions SET result = ? WHERE id = ?", [JSON.stringify({ ...result, recommendations, surprise }), id]);
  }
}
