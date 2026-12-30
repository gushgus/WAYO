// 실제 MySQL 로 확인한다. 임시 데이터베이스를 만들고 끝나면 지우므로 CREATE/DROP 권한이 필요하다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";
import { createApp } from "../src/app.ts";
import { authRepository } from "../src/auth-repository.ts";

const name = `wayo_test_${process.pid}`;
const conn = { host: process.env.DB_HOST ?? "127.0.0.1", port: Number(process.env.DB_PORT ?? 3306), user: process.env.DB_USER ?? "root", password: process.env.DB_PASSWORD ?? "", allowPublicKeyRetrieval: true };
let db: Pool;
let base = "";
let close = () => {};

before(async () => {
  const setup = await mysql.createConnection({ ...conn, multipleStatements: true });
  await setup.query(`CREATE DATABASE ${name}; USE ${name};`);
  await setup.query(await readFile(new URL("../dev/auth-tables.temp.sql", import.meta.url), "utf8"));
  await setup.end();
  db = mysql.createPool({ ...conn, database: name });
  const app = createApp({
    repo: authRepository(db), googleClientId: "test-client", jwtSecret: "x".repeat(32), production: false, trustProxy: 1,
    // 구글 대신: "ok:민지" 는 통과, 나머지는 가짜로 본다.
    verifyGoogle: async c => (c.startsWith("ok:") ? { sub: c.slice(3), email: `${c.slice(3)}@example.com`, name: c.slice(3) } : null),
  });
  const server = app.listen(0);
  await new Promise(r => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
  close = () => server.close();
});
after(async () => {
  close();
  await db.query(`DROP DATABASE ${name}`);
  await db.end();
});

let ip = 0;
async function call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(base + path, {
    method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${++ip % 250}`, ...headers },
  });
  const setCookie = res.headers.get("set-cookie") ?? "";
  return { status: res.status, body: await res.json() as Record<string, any>, setCookie, cookie: setCookie.split(";")[0] };
}
const count = async (table: string) => ((await db.query<RowDataPacket[]>(`SELECT COUNT(*) n FROM ${table}`))[0][0].n as number);
const signup = (sub: string) => call("POST", "/auth/google", { credential: `ok:${sub}`, agreed: true });

test("동의하지 않은 새 계정은 가입되지 않는다", async () => {
  const r = await call("POST", "/auth/google", { credential: "ok:nobody" });
  assert.equal(r.status, 409);
  assert.equal(r.body.code, "CONSENT_REQUIRED");
  assert.equal(await count("users"), 0);
});

test("가입하고, 다시 오면 같은 회원으로 로그인한다", async () => {
  const first = await signup("minji");
  assert.equal(first.status, 200);
  assert.deepEqual([first.body.isNew, first.body.needsProfile], [true, true]);
  assert.match(first.setCookie, /HttpOnly/);
  assert.equal(await count("user_consents"), 3);

  const again = await call("POST", "/auth/google", { credential: "ok:minji" });
  assert.equal(again.body.isNew, false);
  assert.equal(await count("users"), 1);

  const me = await call("GET", "/me", undefined, { authorization: `Bearer ${again.body.token}` });
  assert.equal(me.body.name, "minji");
  await db.query("INSERT INTO user_profiles (user_id, grade) VALUES (?, '중1')", [me.body.id]);
  assert.equal((await signup("minji")).body.needsProfile, false);
});

test("같은 계정이 동시에 가입해도 회원은 하나다", async () => {
  const before = await count("users");
  const rs = await Promise.all(Array.from({ length: 5 }, () => signup("double")));
  assert.deepEqual(rs.map(r => r.status), [200, 200, 200, 200, 200]);
  assert.equal(rs.filter(r => r.body.isNew).length, 1);
  assert.equal(await count("users"), before + 1);
});

test("가짜 증표와 잘못된 토큰은 거절한다", async () => {
  assert.equal((await call("POST", "/auth/google", { credential: "fake", agreed: true })).status, 401);
  assert.equal((await call("POST", "/auth/google", { agreed: true })).status, 400);
  assert.equal((await call("GET", "/me")).status, 401);
  assert.equal((await call("GET", "/me", undefined, { authorization: "Bearer a.b.c" })).status, 401);
});

test("로그인 연장은 토큰을 바꾸고, 쓴 토큰은 다시 못 쓴다", async () => {
  const { cookie } = await signup("refresh");
  const [row] = (await db.query<RowDataPacket[]>("SELECT token_hash FROM refresh_tokens ORDER BY id DESC LIMIT 1"))[0];
  assert.ok(!cookie.includes(row.token_hash));

  const rs = await Promise.all([1, 2].map(() => call("POST", "/auth/refresh", undefined, { cookie })));
  assert.deepEqual(rs.map(r => r.status).sort(), [200, 401]);
  const next = rs.find(r => r.status === 200)!;
  assert.equal((await call("GET", "/me", undefined, { authorization: `Bearer ${next.body.token}` })).status, 200);
  assert.equal((await call("POST", "/auth/refresh", undefined, { cookie: next.cookie })).status, 200);
});

test("기간이 지난 토큰과 로그아웃한 토큰으로는 연장되지 않는다", async () => {
  const old = await signup("expired");
  await db.query("UPDATE refresh_tokens SET expires_at = UTC_TIMESTAMP() - INTERVAL 1 MINUTE");
  assert.equal((await call("POST", "/auth/refresh", undefined, { cookie: old.cookie })).status, 401);

  const { cookie } = await signup("logout");
  assert.equal((await call("POST", "/auth/logout", undefined, { cookie })).status, 200);
  assert.equal((await call("POST", "/auth/refresh", undefined, { cookie })).status, 401);
});

test("같은 곳에서 로그인을 너무 많이 시도하면 막는다", async () => {
  const headers = { "x-forwarded-for": "10.9.9.9" };
  for (let i = 0; i < 20; i++) await call("POST", "/auth/google", { credential: "fake" }, headers);
  const r = await call("POST", "/auth/google", { credential: "fake" }, headers);
  assert.equal(r.status, 429);
  assert.equal(r.body.code, "TOO_MANY_REQUESTS");
});
