import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import mysql from "mysql2/promise";
import { activityRepository } from "./activity.ts";
import { adminRepository } from "./admin-repository.ts";
import { createApp } from "./app.ts";
import { authRepository } from "./auth-repository.ts";
import { careerRepository } from "./career-repository.ts";
import { readConfig } from "./config.ts";
import { googleVerifier } from "./google.ts";
import { memberRepository } from "./member-repository.ts";
import { testRepository } from "./self-test/repository.ts";

const config = readConfig();
const db = mysql.createPool({ ...config.db, charset: "utf8mb4", timezone: "Z", connectionLimit: 10 });
try {
  await db.query("SELECT 1 FROM program_details LIMIT 1");
} catch (e) {
  if ((e as { code?: string }).code !== "ER_NO_SUCH_TABLE") throw e;
  console.error("새 표가 필요해요. npm run setup 을 한 번 실행한 뒤 다시 켜 주세요. (윈도우는 npm.cmd run setup)");
  process.exit(1);
}

// 개발할 때는 vite 가 화면을 맡는다.
const dist = fileURLToPath(new URL("../../dist/", import.meta.url));
const screenDir = config.production && existsSync(dist) ? dist : undefined;

const app = createApp({ ...config, screenDir, repo: authRepository(db), members: memberRepository(db), careers: careerRepository(db), tests: testRepository(db), activities: activityRepository(db), admin: adminRepository(db), verifyGoogle: googleVerifier(config.googleClientId) });
const server = app.listen(config.port, () => console.log(`WAYO API: http://localhost:${config.port}/api/v1`));

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.close(() => { void db.end(); }));
}
