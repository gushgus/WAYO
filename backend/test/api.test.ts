// 실제 MySQL 로 확인한다. 임시 데이터베이스를 만들고 끝나면 지우므로 CREATE/DROP 권한이 필요하다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";
import { moveFromSamples } from "../dev/careers.ts";
import { activityRepository } from "../src/activity.ts";
import { adminRepository } from "../src/admin-repository.ts";
import { createApp } from "../src/app.ts";
import { authRepository } from "../src/auth-repository.ts";
import { careerRepository } from "../src/career-repository.ts";
import { memberRepository } from "../src/member-repository.ts";
import { testRepository } from "../src/self-test/repository.ts";

const name = `wayo_test_${process.pid}`;
const conn = { host: process.env.DB_HOST ?? "127.0.0.1", port: Number(process.env.DB_PORT ?? 3306), user: process.env.DB_USER ?? "root", password: process.env.DB_PASSWORD ?? "", allowPublicKeyRetrieval: true };
let db: Pool;
let base = "";
let close = () => {};

const makeApp = () => createApp({
  repo: authRepository(db), members: memberRepository(db), careers: careerRepository(db), tests: testRepository(db), activities: activityRepository(db), admin: adminRepository(db), googleClientId: "test-client", jwtSecret: "x".repeat(32), production: false, trustProxy: 1,
  // 구글 대신: "ok:민지" 는 통과, 나머지는 가짜로 본다.
  verifyGoogle: async c => (c.startsWith("ok:") ? { sub: c.slice(3), email: `${c.slice(3)}@example.com`, name: c.slice(3) } : null),
});

before(async () => {
  const setup = await mysql.createConnection({ ...conn, multipleStatements: true });
  await setup.query(`CREATE DATABASE ${name}; USE ${name};`);
  await setup.query(await readFile(new URL("../dev/tables.temp.sql", import.meta.url), "utf8"));
  for (const path of ["db/mysql/youth_opportunities_mysql.sql", "db/mysql/program_details_mysql.sql", "db/mysql/country_education_comparison_mysql.sql", "scripts/careernet/schema.mysql.sql", "scripts/careernet/program_links.sql", "db/mysql/program_env_tags_mysql.sql"]) {
    await setup.query(await readFile(new URL(`../../${path}`, import.meta.url), "utf8"));
  }
  await setup.end();
  db = mysql.createPool({ ...conn, database: name, charset: "utf8mb4" });
  const server = makeApp().listen(0);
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

test("안내가 바뀌기 전에 가입한 회원은 바뀐 것만 다시 동의해야 쓸 수 있다", async () => {
  const old = await signup("early");
  const mine = { authorization: `Bearer ${old.body.token}` };
  const [{ id }] = (await db.query<RowDataPacket[]>("SELECT id FROM users WHERE google_sub = 'early'"))[0];
  const history = async () => (await db.query<RowDataPacket[]>("SELECT CONCAT(consent_type, ' ', version) AS c FROM user_consents WHERE user_id = ? ORDER BY id", [id]))[0].map(r => r.c);
  assert.equal((await call("GET", "/me", undefined, mine)).status, 200);
  await db.query("UPDATE user_consents SET version = '2026-12-v1' WHERE user_id = ?", [id]);

  for (const [method, path] of [["GET", "/me"], ["GET", "/catalog"], ["POST", "/test-sessions"], ["PUT", "/me/saved/programs/P001"]]) {
    const r = await call(method, path, undefined, mine);
    assert.deepEqual([r.status, r.body.code, r.body.missing], [403, "CONSENT_REQUIRED", ["privacy"]], path);
  }
  assert.equal((await call("PUT", "/me/consents", { agreed: ["privacy"] })).status, 401);
  for (const body of [{}, { agreed: ["terms"] }, { agreed: "privacy" }]) assert.equal((await call("PUT", "/me/consents", body, mine)).status, 400);
  const again = await Promise.all([1, 2].map(() => call("PUT", "/me/consents", { agreed: ["privacy"] }, mine)));
  assert.deepEqual(again.map(r => r.status), [200, 200]);
  assert.equal((await call("GET", "/me", undefined, mine)).status, 200);
  assert.deepEqual(await history(), ["age_14 2026-12-v1", "terms 2026-12-v1", "privacy 2026-12-v1", "privacy 2026-12-v2"]);

  // 다시 로그인하며 동의한 것도 인정한다. 동의 없이 로그인하면 인정하지 않는다.
  const forget = () => db.query("DELETE FROM user_consents WHERE user_id = ? AND version = '2026-12-v2'", [id]);
  await forget();
  await call("POST", "/auth/google", { credential: "ok:early" });
  assert.equal((await call("GET", "/me", undefined, mine)).status, 403);
  await signup("early");
  assert.equal((await call("GET", "/me", undefined, mine)).status, 200);

  // 동의하지 않고 탈퇴할 수도 있다.
  await forget();
  assert.equal((await call("DELETE", "/me", undefined, mine)).status, 200);
  assert.deepEqual(await history(), []);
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

test("기본 정보를 저장하고 다시 읽는다", async () => {
  const { body } = await signup("profile");
  const auth = { authorization: `Bearer ${body.token}` };
  const put = (b: unknown) => call("PUT", "/me/profile", b, auth);
  assert.equal((await put({ grade: "대1" })).body.code, "INVALID_GRADE");
  assert.equal((await put({ grade: "중1", fields: ["없는 분야"] })).body.code, "INVALID_FIELDS");
  assert.equal((await put({ grade: "중1", fields: ["음악", "기술"], worry: "경험해 볼 기회가 부족해요" })).status, 200);
  assert.equal((await put({ grade: "고2", fields: ["자연", "음악"], worry: "" })).status, 200);
  const me = (await call("GET", "/me", undefined, auth)).body;
  assert.deepEqual([me.profile.grade, me.profile.fields, me.profile.worry, me.needsProfile], ["고2", ["자연", "음악"], "", false]);
});

test("목록에 공고 20건이 화면 모양으로 나온다", async () => {
  assert.equal((await call("GET", "/catalog")).status, 401);
  const { body } = await signup("catalog");
  const c = (await call("GET", "/catalog", undefined, { authorization: `Bearer ${body.token}` })).body;
  assert.deepEqual([c.careers.length, c.countries.length, c.programs.length], [19, 3, 20]);
  const p = (id: string) => c.programs.find((x: { id: string }) => x.id === id);
  assert.deepEqual([p("P003").applyFrom, p("P003").applyTo, p("P003").costWon, p("P003").target], ["2026-12-14", "2027-01-24", 90000, "중학생"]);
  assert.equal(p("P009").applyFrom, "");
  assert.equal(p("P016").online, false);
  assert.ok(p("P018").todo.includes("보호자 동의: 확인 필요"));
  const ids = new Set(c.careers.map((x: { id: string }) => x.id));
  assert.deepEqual(c.programs.flatMap((x: { careers: string[] }) => x.careers).filter((id: string) => !ids.has(id)), []);
});

test("저장은 내 것만 바뀌고, 탈퇴하면 기록이 모두 지워진다", async () => {
  const [a, b] = [await signup("saver"), await signup("other")];
  const [mine, other] = [a, b].map(r => ({ authorization: `Bearer ${r.body.token}` }));
  const saved = async (h: Record<string, string>) => (await call("GET", "/me", undefined, h)).body.saved;
  for (const path of ["/me/saved/programs/P001", "/me/saved/programs/P001", "/me/saved/careers/sw-dev"]) assert.equal((await call("PUT", path, undefined, mine)).status, 200);
  assert.equal((await call("PUT", "/me/saved/programs/P999", undefined, mine)).status, 404);
  assert.equal((await call("PUT", "/me/saved/constructor/x", undefined, mine)).status, 404);
  assert.deepEqual(await saved(mine), { careers: ["sw-dev"], programs: ["P001"] });
  await call("DELETE", "/me/saved/programs/P001", undefined, other);
  await call("DELETE", "/me/saved/careers/sw-dev", undefined, mine);
  assert.deepEqual(await saved(mine), { careers: [], programs: ["P001"] });

  assert.equal((await call("DELETE", "/me", undefined, mine)).status, 200);
  assert.equal((await call("GET", "/me", undefined, mine)).status, 401);
  assert.equal((await call("POST", "/auth/refresh", undefined, { cookie: a.cookie })).status, 401);
  assert.equal(await count("saved_items"), 0);
});

const bearer = async (sub: string) => ({ authorization: `Bearer ${(await signup(sub)).body.token}` });
/** 학습 환경은 함께·실습·자율·깊게 쪽으로 답한다. */
function answerFor(q: { id: string; kind: string; options: { value: string }[] }) {
  if (q.kind === "triple") return `${q.options[0].value},${q.options[1].value}`;
  if (q.kind === "ab") return ["q46", "q48", "q50", "q52"].includes(q.id) ? "2" : "-2";
  return q.options[Number(q.id.slice(1)) % q.options.length].value;
}

test("테스트: 답을 저장하고 이어서 하고, 끝낸 결과를 보관한다", async () => {
  const [mine, other] = [await bearer("tester"), await bearer("stranger")];
  await call("PUT", "/me/profile", { grade: "고1", fields: ["기술"] }, mine);
  assert.equal((await call("GET", "/tests/current")).status, 401);
  assert.equal((await call("GET", "/catalog", undefined, mine)).body.programs[0].match, null);

  const [a, b] = await Promise.all([call("POST", "/test-sessions", undefined, mine), call("POST", "/test-sessions", undefined, mine)]);
  assert.equal(a.body.id, b.body.id);
  const { id, questions } = a.body;
  assert.equal(questions.length, 59);
  const path = `/test-sessions/${id}`;
  assert.equal((await call("PUT", `${path}/answers/q1`, { answer: "9" }, mine)).status, 400);
  assert.equal((await call("PUT", `${path}/answers/q1`, { answer: "3" }, other)).status, 404);
  await call("PUT", `${path}/answers/q1`, { answer: "3" }, mine);
  await call("PUT", `${path}/answers/q1`, { answer: "5" }, mine);
  assert.deepEqual((await call("POST", "/test-sessions", undefined, mine)).body.answers, { q1: "5" });
  assert.equal((await call("GET", "/me", undefined, mine)).body.inProgress, true);
  assert.equal((await call("POST", `${path}/complete`, undefined, mine)).body.code, "TEST_INCOMPLETE");

  for (const q of questions) assert.equal((await call("PUT", `${path}/answers/${q.id}`, { answer: answerFor(q) }, mine)).status, 200);
  assert.equal((await call("POST", `${path}/complete`, undefined, other)).status, 404);
  assert.equal((await call("POST", `${path}/complete`, undefined, mine)).status, 200);
  assert.equal((await call("POST", `${path}/complete`, undefined, mine)).status, 200);
  assert.equal((await call("PUT", `${path}/answers/q1`, { answer: "1" }, mine)).status, 409);

  const me = (await call("GET", "/me", undefined, mine)).body;
  assert.deepEqual([me.tests.length, me.inProgress], [1, false]);
  assert.ok(Math.abs(Date.now() - Date.parse(me.tests[0].completed_at)) < 60_000);
  assert.deepEqual(me.tests[0].result.env.map((x: { label: string }) => x.label), ["함께", "실습", "자율", "깊게"]);

  const programs = (await call("GET", "/catalog", undefined, mine)).body.programs;
  const match = (x: string) => programs.find((p: { id: string }) => p.id === x).match;
  assert.deepEqual(match("P020"), { score: 8, same: ["함께", "실습", "자율"] });
  assert.equal(match("P011").score, -8);

  const again = await call("POST", "/test-sessions", undefined, mine);
  assert.notEqual(again.body.id, id);
  assert.equal((await call("GET", "/me", undefined, mine)).body.tests.length, 1);
});

test("활동 기록: 남길 것만 남기고, 탈퇴하면 답과 함께 지운다", async () => {
  const mine = await bearer("walker");
  const log = (body: unknown) => call("POST", "/me/activities", body, mine);
  for (const [type, id] of [["programs", "P001"], ["careers", "sw-dev"], ["programs", "P001"]]) assert.equal((await log({ action: "view", type, id })).status, 200);
  await log({ action: "apply_click", type: "programs", id: "P001" });
  assert.equal((await log({ action: "test_complete", type: "test", id: "1" })).status, 400);
  assert.equal((await log({ action: "view", type: "programs", id: "P999" })).status, 404);
  assert.equal((await log({ action: "view" })).status, 404);
  await call("PUT", "/me/saved/programs/P002", undefined, mine);
  const session = await call("POST", "/test-sessions", undefined, mine);
  await call("PUT", `/test-sessions/${session.body.id}/answers/q1`, { answer: "3" }, mine);

  const me = (await call("GET", "/me", undefined, mine)).body;
  assert.deepEqual(me.recent, [{ type: "careers", id: "sw-dev" }, { type: "programs", id: "P001" }]);
  const [rows] = await db.query<RowDataPacket[]>("SELECT action FROM activity_logs WHERE user_id = ? ORDER BY id", [me.id]);
  assert.deepEqual(rows.map(r => r.action), ["view", "view", "apply_click", "save", "test_start"]);

  await call("DELETE", "/me", undefined, mine);
  for (const [table, where] of [["activity_logs", `user_id = ${me.id}`], ["test_sessions", `user_id = ${me.id}`], ["test_answers", `session_id = ${session.body.id}`]]) {
    assert.equal(await count(`${table} WHERE ${where}`), 0);
  }
});

test("여러 항목을 한꺼번에 저장해도 모두 성공한다", async () => {
  const mine = await bearer("fast");
  const all = await Promise.all(Array.from({ length: 20 }, (_, i) => call("PUT", `/me/saved/programs/P${String(i + 1).padStart(3, "0")}`, undefined, mine)));
  assert.ok(all.every(r => r.status === 200));
});

test("학습 환경 태그: 팀장 태그와 우리 태그가 모두 들어 있고 서로 반대되지 않는다", async () => {
  const [rows] = await db.query<RowDataPacket[]>("SELECT program_id, tag FROM program_env_tags");
  const has = (id: string, tag: string) => rows.some(r => r.program_id === id && r.tag === tag);
  assert.equal(new Set(rows.map(r => r.program_id)).size, 20);
  assert.ok(has("P018", "깊게") && has("P019", "깊게"), "팀장 태그");
  assert.ok(has("P011", "함께") && has("P011", "개념"), "우리 태그");
  assert.equal(await count("program_env_basis"), 20);
  assert.ok(await count("program_traits") >= 20);
});

test("나라 비교: 세 나라의 모든 칸이 채워져 있다", async () => {
  const c = (await call("GET", "/catalog", undefined, await bearer("country"))).body.countries;
  assert.deepEqual(c.map((x: { code: string }) => x.code), ["kr", "us", "de"]);
  for (const x of c) assert.equal(Object.values(x.info).filter(Boolean).length, 12);
  assert.deepEqual([c[0].tags, c[2].tags], [["이론", "안내"], ["실습", "자율", "깊게"]]);
});

test("화면별 조회 API: 목록을 나눠 받고, 남의 결과는 볼 수 없다", async () => {
  const fields = await call("GET", "/fields");
  assert.equal(fields.status, 200);
  assert.ok(fields.body.fields.some((f: { id: string }) => f.id === "기술"));

  const mine = await bearer("viewer"), other = await bearer("stranger");
  const get = async (path: string, who = mine) => (await call("GET", path, undefined, who)).body;
  await call("PUT", "/me/profile", { grade: "고1", fields: ["기술"] }, mine);
  for (const path of ["/home", "/careers", "/programs", "/programs/P001", "/me/saved?type=career", "/me/recommendations", "/me/program-recommendations", "/test-sessions", "/test-sessions/current"]) assert.equal((await call("GET", path)).status, 401, path);

  assert.deepEqual([(await get("/home")).next, (await get("/test-sessions/current")).code, await get("/me/recommendations")], ["start_test", "NO_CURRENT_TEST", { testId: null, recommendations: [], surprise: [] }]);
  assert.deepEqual((await get("/me/program-recommendations")).items, []);
  const { id, questions } = (await call("POST", "/test-sessions", undefined, mine)).body;
  await call("PUT", `/test-sessions/${id}/answers/q1`, { answer: "5" }, mine);
  const current = await get("/test-sessions/current");
  assert.deepEqual([current.id, current.answers, current.questions.length], [id, { q1: "5" }, questions.length]);
  assert.equal((await get("/test-sessions/current", other)).code, "NO_CURRENT_TEST");
  assert.equal((await get("/home")).next, "continue_test");
  assert.equal((await get(`/test-sessions/${id}/result`)).code, "TEST_INCOMPLETE");
  for (const q of questions) await call("PUT", `/test-sessions/${id}/answers/${q.id}`, { answer: q.kind === "scale" ? (["q1", "q2", "q3", "q19", "q20", "q21"].includes(q.id) ? "5" : "2") : answerFor(q) }, mine);
  await call("POST", `/test-sessions/${id}/complete`, undefined, mine);

  const result = await get(`/test-sessions/${id}/result`);
  assert.equal((await call("GET", `/test-sessions/${id}/result`, undefined, other)).status, 404);
  assert.deepEqual((await get("/test-sessions")).items.map((x: { id: number; headline: string }) => [x.id, x.headline]), [[id, result.result.headline]]);
  assert.deepEqual((await get("/test-sessions", other)).items, []);
  const jobs = await get("/me/recommendations?kind=job");
  assert.ok(jobs.recommendations.length && jobs.recommendations.every((c: { kind: string; reasons: string[] }) => c.kind === "job" && c.reasons.length));
  assert.deepEqual((await get(`/careers/${jobs.recommendations[0].id}`)).reasons, jobs.recommendations[0].reasons);
  const home = await get("/home");
  assert.deepEqual([home.next, home.recommendations.length <= 3, home.recommendations.length > 0], ["careers", true, true]);

  // 끝까지 넘기면 빠지거나 겹치는 것 없이 모두 나온다.
  for (const [path, size] of [["/programs?limit=7", 20], ["/careers?limit=6", (await get("/catalog")).careers.length]] as const) {
    const ids: string[] = [];
    for (let cursor: string | null = ""; cursor !== null;) {
      const r = await get(`${path}&cursor=${cursor}`);
      ids.push(...r.items.map((x: { id: string }) => x.id));
      cursor = r.nextCursor;
    }
    assert.deepEqual([ids.length, new Set(ids).size], [size, size], path);
  }
  const free = (await get(`/programs?maxCostKrw=0&grade=${encodeURIComponent("중1")}&limit=100`)).items;
  assert.ok(free.length && free.every((p: { costWon: number; grades: string[] }) => p.costWon === 0 && p.grades.includes("중1")));
  const tech = (await get(`/programs?fieldId=${encodeURIComponent("기술")}`)).items;
  assert.deepEqual(tech.map((p: { id: string }) => p.id).sort(), ["P003", "P006", "P007", "P012"]);
  for (const bad of ["/programs?grade=x", "/programs?status=x", "/programs?maxCostKrw=-1", "/programs?cursor=P999", "/programs?online=1", "/careers?kind=x", "/me/saved?type=course", "/me/saved", "/programs?q=a&q=b"]) assert.equal((await call("GET", bad, undefined, mine)).status, 400, bad);
  assert.equal((await call("GET", "/programs/P999", undefined, mine)).status, 404);

  await call("PUT", "/me/saved/programs/P002", undefined, mine);
  assert.deepEqual((await get("/me/saved?type=program")).items.map((p: { id: string }) => p.id), ["P002"]);
  assert.deepEqual((await get("/me/saved?type=career")).items, []);
});

test("관리자: 등록·수정과 오래된 자료, 마감된 프로그램의 비슷한 것", async () => {
  const user = await bearer("plain"), boss = await bearer("boss");
  await db.query("UPDATE users SET role = 'admin' WHERE google_sub = 'boss'");
  const body = {
    name: "테스트 캠프", category: "캠프", summary: "앱을 만들어요", country: "대한민국", organizer: "테스트 기관", eligibility: "중학생", participation: "팀", place: "온라인", language: "한국어", cost: "무료",
    benefits: "수료증", period: "3일", guardianConsent: "필요", url: "https://example.com/a", applyFrom: null, applyTo: "2099-01-01", field: "기술", gradeFrom: "중1", gradeTo: "중3", interests: ["만들기"], envTags: ["함께"],
  };
  for (const [method, path] of [["POST", "/admin/programs"], ["PATCH", "/admin/programs/P001"], ["GET", "/admin/programs/P001"], ["GET", "/admin/stale-items"]]) {
    const data = method === "GET" ? undefined : body;
    assert.equal((await call(method, path, data)).status, 401);
    assert.equal((await call(method, path, data, user)).status, 403);
  }
  for (const [field, wrong] of Object.entries({ name: " ", url: "javascript:alert(1)", applyTo: "2027-02-30", applyFrom: "2099-02-01", field: "없음", gradeTo: "초6", interests: [], envTags: ["x"], careers: ["sw-dev"], cost: "가".repeat(256) })) {
    const r = await call("POST", "/admin/programs", { ...body, [field]: wrong }, boss);
    assert.deepEqual([r.status, r.body.code, r.body.field], [400, "INVALID_PROGRAM", field === "applyFrom" ? "applyTo" : field], field);
  }
  assert.equal(await count("youth_opportunities"), 20);

  const made = await Promise.all([1, 2, 3].map(() => call("POST", "/admin/programs", body, boss)));
  assert.deepEqual(made.map(r => r.status), [201, 201, 201]);
  assert.deepEqual(made.map(r => r.body.id).sort(), ["P021", "P022", "P023"]);
  const seen = (await call("GET", "/programs/P021", undefined, user)).body;
  assert.deepEqual([seen.field, seen.grades, seen.online, seen.env, seen.applyFrom, seen.status, seen.similar], ["기술", ["중1", "중2", "중3"], true, ["함께", null, null, null], "", "open", []]);

  // 보낸 값만 바뀐다. 아무것도 보내지 않으면 확인한 날짜만 바뀐다.
  const before = (await call("GET", "/admin/programs/P003", undefined, boss)).body;
  await db.query("UPDATE youth_opportunities SET last_verified = '2020-01-01' WHERE id IN ('P003', 'P021')");
  await db.query("UPDATE youth_opportunities SET last_verified = '2020-01-01', application_deadline = '2020-02-01' WHERE id = 'P022'");
  const stale = async () => (await call("GET", "/admin/stale-items?days=365", undefined, boss)).body.items.map((x: { id: string }) => x.id);
  assert.deepEqual((await stale()).filter((x: string) => x.startsWith("P")), before.applyTo >= new Date().toISOString().slice(0, 10) ? ["P003", "P021"] : ["P021"]);
  assert.equal((await call("PATCH", "/admin/programs/P003", {}, boss)).status, 200);
  assert.deepEqual((await call("GET", "/admin/programs/P003", undefined, boss)).body, before);
  await call("PATCH", "/admin/programs/P021", { name: "바꾼 이름", envTags: [] }, boss);
  const edited = (await call("GET", "/admin/programs/P021", undefined, boss)).body;
  assert.deepEqual([edited.name, edited.envTags, edited.organizer], ["바꾼 이름", [], "테스트 기관"]);
  assert.deepEqual((await stale()).filter((x: string) => x.startsWith("P")), []);
  assert.equal((await call("PATCH", "/admin/programs/P999", {}, boss)).status, 404);
  assert.equal((await call("GET", "/admin/stale-items?days=x", undefined, boss)).status, 400);

  const closed = (await call("GET", "/programs/P022", undefined, user)).body;
  assert.equal(closed.status, "closed");
  assert.ok(closed.similar.length && closed.similar.length <= 3);
  assert.ok(closed.similar.every((p: { id: string; reason: string; applyTo: string }) => p.id !== "P022" && p.reason && p.applyTo >= "2026"));
  assert.ok(closed.similar.slice(0, 2).every((p: { name: string }) => ["바꾼 이름", "테스트 캠프"].includes(p.name)));
  await db.query("INSERT INTO user_profiles (user_id, grade) SELECT id, '고3' FROM users WHERE google_sub = 'plain'");
  assert.ok((await call("GET", "/programs/P022", undefined, user)).body.similar.every((p: { grades: string[] }) => p.grades.includes("고3")));

  for (const t of ["program_traits", "program_env_tags", "program_details", "youth_opportunities"]) await db.query(`DELETE FROM ${t} WHERE ${t === "youth_opportunities" ? "id" : "program_id"} IN ('P021', 'P022', 'P023')`);
});

test("커리어넷 자료가 있으면 예시 대신 쓰고, 예시로 남긴 저장과 추천을 옮긴다", async () => {
  const mine = await bearer("mover");
  await call("PUT", "/me/profile", { grade: "고1", fields: ["기술"] }, mine);
  await call("PUT", "/me/saved/careers/computer", undefined, mine);
  await call("POST", "/me/activities", { action: "view", type: "careers", id: "computer" }, mine);
  const { id, questions } = (await call("POST", "/test-sessions", undefined, mine)).body;
  for (const q of questions) await call("PUT", `/test-sessions/${id}/answers/${q.id}`, { answer: q.kind === "scale" ? (["q1", "q2", "q3", "q19", "q20", "q21"].includes(q.id) ? "5" : "2") : answerFor(q) }, mine);
  await call("POST", `/test-sessions/${id}/complete`, undefined, mine);

  const job = (n: number) => ({ type: "job", code: `t${n}`, name: n ? `테스트 직업 ${n}` : "모바일앱개발자", field: n < 4 ? "IT/SW" : "음식", summary: "앱을 만들어요. 둘째 문장이에요.",
    detail: { themes: [n < 4 ? "IT/SW" : "음식"], list: { aptit_name: n < 4 ? "IT관련전문직" : "조리 관련직", views: n }, view: { workList: [{ work: "- <b>기능</b>을 정해요" }], forecastList: [{ forecast: "늘어나요" }], baseInfo: { edit_dt: "2023-02-22" }, performList: { environment: [null] }, certiList: "" } },
    traits: [["interest", "만들기"], ["strength", "다루는 힘"]].map(([type, trait]) => ({ type, trait, weight: 3, reason: "" })) });
  const jobs = Array.from({ length: 8 }, (_, n) => job(n));
  const major = { type: "major", code: "569", name: "컴퓨터공학과", field: "공학계열", summary: "컴퓨터를 배워요.", traits: jobs[0].traits,
    detail: { school: "대학교", list: {}, view: { main_subject: [{ SBJECT_NM: "운영체제", SBJECT_SUMRY: "원리를 배워요" }] } } };
  const { save } = await import(new URL("../../scripts/careernet/db.mjs", import.meta.url).href);
  const one = await db.getConnection();
  await save(one, { rows: [...jobs, major], pairs: [[jobs[0], major], [jobs[1], major]], today: "2026-12-31" });
  one.release();
  const links = await mysql.createConnection({ ...conn, database: name, charset: "utf8mb4", multipleStatements: true });
  await links.query(await readFile(new URL("../../scripts/careernet/program_links.sql", import.meta.url), "utf8"));
  await links.end();
  await moveFromSamples(db);
  await moveFromSamples(db);

  const before = base, beforeClose = close;
  const server = makeApp().listen(0);
  await new Promise(r => server.once("listening", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
  close = () => { beforeClose(); server.close(); };

  const c = (await call("GET", "/catalog", undefined, mine)).body;
  const find = (x: string) => c.careers.find((y: { name: string }) => y.name === x);
  const app = find("모바일앱개발자"), computer = find("컴퓨터공학과");
  assert.equal(c.careers.length, 9);
  assert.deepEqual([app.summary, app.field, app.popularity, app.group], ["앱을 만들어요.", "IT/SW", undefined, undefined]);
  assert.ok(c.programs.find((p: { id: string }) => p.id === "P006").careers.includes(app.id));

  const detail = (await call("GET", `/careers/${app.id}`, undefined, mine)).body;
  assert.deepEqual([detail.summary, detail.list, detail.future, detail.source], ["앱을 만들어요. 둘째 문장이에요.", ["기능을 정해요"], "늘어나요", "커리어넷, 2023-02-22 수정"]);
  assert.deepEqual([detail.related, detail.similar[0]], [[computer.id], find("테스트 직업 1").id]);
  const m = (await call("GET", `/careers/${computer.id}`, undefined, mine)).body;
  assert.deepEqual([m.list, m.source], [["운영체제: 원리를 배워요"], "커리어넷, 2026-12-31 확인"]);
  assert.equal((await call("GET", "/careers/computer", undefined, mine)).status, 404);

  const me = (await call("GET", "/me", undefined, mine)).body;
  assert.deepEqual(me.saved.careers, [computer.id]);
  assert.deepEqual(me.recent, [{ type: "careers", id: computer.id }]);
  // 고른 분야(기술)의 프로그램이 있는 직업이 먼저, 같은 직업군은 두 개까지
  assert.deepEqual(me.tests[0].result.recommendations.map((r: { id: string }) => r.id),
    [app.id, find("테스트 직업 3").id, find("테스트 직업 7").id, find("테스트 직업 6").id, computer.id]);
  base = before;
});
