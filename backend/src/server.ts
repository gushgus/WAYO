import mysql from "mysql2/promise";
import { activityRepository } from "./activity.ts";
import { createApp } from "./app.ts";
import { authRepository } from "./auth-repository.ts";
import { careerRepository } from "./career-repository.ts";
import { readConfig } from "./config.ts";
import { googleVerifier } from "./google.ts";
import { memberRepository } from "./member-repository.ts";
import { testRepository } from "./self-test/repository.ts";

const config = readConfig();
const db = mysql.createPool({ ...config.db, charset: "utf8mb4", timezone: "Z", connectionLimit: 10 });
await db.query("SELECT 1");

const app = createApp({ ...config, repo: authRepository(db), members: memberRepository(db), careers: careerRepository(db), tests: testRepository(db), activities: activityRepository(db), verifyGoogle: googleVerifier(config.googleClientId) });
const server = app.listen(config.port, () => console.log(`WAYO API: http://localhost:${config.port}/api/v1`));

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.close(() => { void db.end(); }));
}
