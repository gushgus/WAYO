// 내 컴퓨터에서 처음 한 번: DB 와 전용 계정, 임시 표를 만들고 .env 를 채운다. 다시 실행해도 회원 자료는 지우지 않는다.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { parseEnv } from "node:util";
import mysql, { type RowDataPacket } from "mysql2/promise";
import { countCareers, importCareers, moveFromSamples } from "./careers.ts";

const envFile = new URL("../.env", import.meta.url);
const file = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
let text = existsSync(envFile) ? readFileSync(envFile, "utf8").replace(/^\uFEFF/, "") : file("../.env.example");
const env = parseEnv(text);
const put = (name: string, value: string) => {
  const line = new RegExp(`^${name}=.*$`, "m");
  text = line.test(text) ? text.replace(line, () => `${name}=${value}`) : `${text.trimEnd()}\n${name}=${value}\n`;
};

let hidden = false;
const output = new Writable({ write(chunk, _enc, done) { if (!hidden) process.stdout.write(chunk); done(); } });
const rl = createInterface({ input: process.stdin, output, terminal: true });
async function ask(question: string, secret = false) {
  process.stdout.write(question);
  hidden = secret;
  const answer = (await rl.question("")).trim();
  hidden = false;
  if (secret) process.stdout.write("\n");
  return answer;
}

async function main() {
  let careersFailed = false;
  let clientId = env.GOOGLE_CLIENT_ID ?? "";
  while (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)) {
    clientId = await ask("구글 클라이언트 ID (.apps.googleusercontent.com 으로 끝나요): ");
  }
  const rootPassword = await ask("MySQL root 비밀번호 (입력해도 화면에 안 보여요): ", true);

  const port = Number(env.DB_PORT || 3306);
  const db = mysql.createPool({
    host: "127.0.0.1", port, user: "root", password: rootPassword, connectionLimit: 1,
    charset: "utf8mb4", multipleStatements: true, allowPublicKeyRetrieval: true,
  });
  try {
    const password = env.DB_USER === "wayo" && env.DB_PASSWORD ? env.DB_PASSWORD : `${randomBytes(18).toString("base64url")}-aA1`;
    await db.query("CREATE DATABASE IF NOT EXISTS wayo CHARACTER SET utf8mb4");
    await db.query("CREATE USER IF NOT EXISTS 'wayo'@'localhost' IDENTIFIED BY ?", [password]);
    await db.query("ALTER USER 'wayo'@'localhost' IDENTIFIED BY ?", [password]);
    await db.query("GRANT ALL PRIVILEGES ON wayo.* TO 'wayo'@'localhost'");
    await db.query("USE wayo");
    await db.query(file("tables.temp.sql"));
    // 처음 버전으로 설치한 컴퓨터에는 고민 칸이 없다.
    const [worry] = await db.query<RowDataPacket[]>("SHOW COLUMNS FROM user_profiles LIKE 'worry'");
    if (!worry.length) await db.query("ALTER TABLE user_profiles ADD COLUMN worry VARCHAR(60) NOT NULL DEFAULT ''");
    // 잠깐 쓰던 옛 태그 표. 회원 자료가 아니라 아래에서 새 구조로 다시 채운다.
    const [oldTags] = await db.query<RowDataPacket[]>("SHOW TABLES LIKE 'program_env_tags'");
    if (oldTags.length && (await db.query<RowDataPacket[]>("SHOW COLUMNS FROM program_env_tags LIKE 'social'"))[0].length) await db.query("DROP TABLE program_env_tags");
    for (const table of ["youth_opportunities", "country_education_comparison"]) {
      const [found] = await db.query<RowDataPacket[]>("SHOW TABLES LIKE ?", [table]);
      if (!found.length) await db.query(file(`../../db/mysql/${table}_mysql.sql`));
    }
    await db.query(file("../../scripts/careernet/schema.mysql.sql"));
    if (!await countCareers(db)) {
      const key = await ask("커리어넷 인증키 (입력해도 화면에 안 보여요. 없으면 그냥 Enter): ", true);
      // 자료를 못 받아도 나머지 설치는 끝낸다. 화면에는 예시 직업·전공이 나온다.
      if (key) try {
        console.log("커리어넷에서 직업과 전공을 받아요. 2~5분 걸려요.");
        importCareers(key, { host: "127.0.0.1", port, user: "wayo", password, database: "wayo" });
      } catch {
        careersFailed = true;
      }
    }
    await db.query(file("../../db/mysql/program_details_mysql.sql"));
    const LINKS = ["program_careers", "program_env_tags", "program_traits"];
    const EDITED = "program_id IN (SELECT program_id FROM program_details WHERE edited_at IS NOT NULL)";
    // 아래 팀 SQL 은 빠진 연결을 다시 채운다. 관리자가 고친 프로그램은 고친 그대로 두려고 따로 두었다가 되돌린다.
    const [editedRows] = await db.query<RowDataPacket[]>("SELECT program_id FROM program_details WHERE edited_at IS NOT NULL LIMIT 1");
    if (editedRows.length) for (const t of LINKS) await db.query(`CREATE TEMPORARY TABLE keep_${t} AS SELECT * FROM ${t} WHERE ${EDITED}`);
    await db.query(file("../../scripts/careernet/program_links.sql"));
    if (await countCareers(db)) await moveFromSamples(db);
    await db.query(file("../../db/mysql/program_env_tags_mysql.sql"));
    if (editedRows.length) for (const t of LINKS) await db.query(`DELETE FROM ${t} WHERE ${EDITED}; INSERT INTO ${t} SELECT * FROM keep_${t}`);

    put("GOOGLE_CLIENT_ID", clientId);
    if ((env.JWT_SECRET ?? "").length < 32) put("JWT_SECRET", randomBytes(48).toString("base64url"));
    for (const [k, v] of Object.entries({ DB_HOST: "127.0.0.1", DB_PORT: String(port), DB_USER: "wayo", DB_PASSWORD: password, DB_NAME: "wayo" })) put(k, v);
    writeFileSync(envFile, text);
  } finally {
    await db.end();
  }
  if (careersFailed) console.log("\n커리어넷 자료는 받지 못했어요. 인증키와 인터넷을 확인하고 npm run setup 을 다시 실행하면 이어서 받아요. 그동안은 예시 직업과 전공이 보여요.");
  console.log("\n준비됐어요. 이제 npm run dev 로 백엔드를 켜세요.");
}

try {
  await main();
} catch (e) {
  const { code, message } = e as { code?: string; message: string };
  console.error(
    code === "ER_ACCESS_DENIED_ERROR" ? "\nroot 비밀번호가 달라요. 다시 실행해 주세요."
      : code === "ECONNREFUSED" ? "\nMySQL 이 꺼져 있어요. 윈도우 '서비스'에서 MySQL80 을 시작하고 다시 실행해 주세요."
      : `\n설치하지 못했어요: ${message}`,
  );
  process.exitCode = 1;
} finally {
  rl.close();
}
