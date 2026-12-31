// 내 컴퓨터에서 처음 한 번: DB 와 전용 계정, 임시 표를 만들고 .env 를 채운다. 다시 실행해도 회원 자료는 지우지 않는다.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { parseEnv } from "node:util";
import mysql from "mysql2/promise";
import { prepareTables } from "./tables.ts";

const envFile = new URL("../.env", import.meta.url);
let text = readFileSync(existsSync(envFile) ? envFile : new URL("../.env.example", import.meta.url), "utf8").replace(/^\uFEFF/, "");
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
  let clientId = env.GOOGLE_CLIENT_ID ?? "";
  while (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)) {
    clientId = await ask("구글 클라이언트 ID (.apps.googleusercontent.com 으로 끝나요): ");
  }
  const rootPassword = await ask("MySQL root 비밀번호 (입력해도 화면에 안 보여요): ", true);

  const port = Number(env.DB_PORT || 3306);
  let careersFailed = false;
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
    careersFailed = await prepareTables(db, { host: "127.0.0.1", port, user: "wayo", password, database: "wayo" },
      () => ask("커리어넷 인증키 (입력해도 화면에 안 보여요. 없으면 그냥 Enter): ", true));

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
