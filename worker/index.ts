// /api/v1 은 여기서, 나머지 화면은 정적 파일(ASSETS)이 처리한다.
import { type Context, Hono } from "hono";
import { FIELDS, GRADES, WORRIES } from "../src/types";
import { CAREERS, COURSES, PROGRAMS } from "./catalog";
import { bad, clean, describeError, rateLimited, sha256 } from "./lib";
import { buildResult } from "./score";
import { CHAPTERS, QUESTIONS, shuffled, TEST_VERSION, validAnswer } from "./traits";

type Env = { Bindings: { DB: D1Database; ASSETS: Fetcher; GOOGLE_CLIENT_ID?: string }; Variables: { uid: number } };
type C = Context<Env>;
type TestRow = { id: number; user_id: number; answers: string; result: string | null; completed_at: string | null; created_at: string };
const CONSENT = "2026-12-v1";

const app = new Hono<Env>().basePath("/api/v1");
app.use("*", async (c, next) => {
  await next();
  c.header("cache-control", "no-store");
});

app.get("/config", c => c.json({ googleClientId: c.env.GOOGLE_CLIENT_ID ?? "" }));

async function startSession(c: C, provider: string, providerId: string, email: string, name: string) {
  await c.env.DB.prepare(
    "INSERT INTO users (provider, provider_id, email, name, consent_version, consented_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(provider, provider_id) DO UPDATE SET consent_version = excluded.consent_version, consented_at = excluded.consented_at",
  ).bind(provider, providerId, email, name, CONSENT, new Date().toISOString()).run();
  const user = await c.env.DB.prepare("SELECT id, grade FROM users WHERE provider = ? AND provider_id = ?").bind(provider, providerId).first<{ id: number; grade: string }>();
  const token = crypto.randomUUID() + crypto.randomUUID();
  await c.env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(await sha256(token), user!.id, new Date(Date.now() + 30 * 864e5).toISOString()).run();
  return c.json({ token, needsProfile: !user!.grade });
}

app.post("/auth/google", async c => {
  const b = await c.req.json().catch(() => ({})) as Record<string, unknown>;
  if (b.agreed !== true) return bad(c, "필수 항목에 모두 동의해 주세요");
  if (!c.env.GOOGLE_CLIENT_ID) return bad(c, "구글 로그인이 아직 연결되지 않았어요");
  if (await rateLimited(c as never, "login", 20, 600)) return bad(c, "잠시 뒤 다시 시도해 주세요", 429);
  const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(clean(b.credential, 4000))}`);
  const info = await res.json().catch(() => ({})) as Record<string, string>;
  if (!res.ok || info.aud !== c.env.GOOGLE_CLIENT_ID) return bad(c, "구글 로그인을 확인하지 못했어요. 다시 시도해 주세요");
  return startSession(c, "google", info.sub, info.email ?? "", clean(info.given_name || info.name, 20));
});

// 구글 로그인을 연결하기 전에만 열리는 체험 계정. 누를 때마다 새 계정이라 남의 기록은 보이지 않는다.
app.post("/auth/demo", async c => {
  const b = await c.req.json().catch(() => ({})) as Record<string, unknown>;
  if (c.env.GOOGLE_CLIENT_ID) return bad(c, "없는 기능이에요", 404);
  if (b.agreed !== true) return bad(c, "필수 항목에 모두 동의해 주세요");
  if (await rateLimited(c as never, "demo", 30, 600)) return bad(c, "잠시 뒤 다시 시도해 주세요", 429);
  return startSession(c, "demo", crypto.randomUUID(), "", "체험");
});

app.use("*", async (c, next) => {
  const token = (c.req.header("authorization") ?? "").replace(/^Bearer /, "");
  const row = token && await c.env.DB.prepare("SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?")
    .bind(await sha256(token), new Date().toISOString()).first<{ user_id: number }>();
  if (!row) return c.json({ error: "로그인이 필요해요" }, 401);
  c.set("uid", row.user_id);
  await next();
});

app.post("/auth/logout", async c => {
  await c.env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256((c.req.header("authorization") ?? "").replace(/^Bearer /, ""))).run();
  return c.json({ ok: true });
});

app.get("/catalog", c => c.json({
  careers: CAREERS, courses: COURSES, programs: PROGRAMS,
  today: new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10),
}));

app.get("/me", async c => {
  const u = await c.env.DB.prepare("SELECT id, name, grade, fields, worry FROM users WHERE id = ?").bind(c.get("uid")).first<Record<string, string>>();
  if (!u) return c.json({ error: "로그인이 필요해요" }, 401);
  const saved: Record<string, string[]> = { careers: [], courses: [], programs: [] };
  const rows = await c.env.DB.prepare("SELECT type, item_id FROM saved WHERE user_id = ? ORDER BY created_at DESC").bind(c.get("uid")).all<{ type: string; item_id: string }>();
  for (const r of rows.results) saved[r.type]?.push(r.item_id);
  const tests = await c.env.DB.prepare("SELECT id, result, completed_at FROM test_sessions WHERE user_id = ? AND test_version = ? ORDER BY id DESC LIMIT 20").bind(c.get("uid"), TEST_VERSION).all<TestRow>();
  return c.json({
    profile: { ...u, fields: JSON.parse(u.fields) },
    saved,
    tests: tests.results.filter(t => t.result).map(t => ({ id: t.id, completed_at: t.completed_at, result: JSON.parse(t.result!) })),
    inProgress: tests.results.some(t => !t.result),
  });
});

app.put("/me/profile", async c => {
  const b = await c.req.json().catch(() => ({})) as Record<string, unknown>;
  const grade = clean(b.grade, 4), worry = clean(b.worry, 60);
  const fields = Array.isArray(b.fields) ? FIELDS.filter(f => (b.fields as unknown[]).includes(f)) : [];
  if (!GRADES.includes(grade)) return bad(c, "학년을 골라 주세요");
  if (worry && !WORRIES.includes(worry)) return bad(c, "고민을 다시 골라 주세요");
  await c.env.DB.prepare("UPDATE users SET grade = ?, fields = ?, worry = ? WHERE id = ?").bind(grade, JSON.stringify(fields), worry, c.get("uid")).run();
  return c.json({ ok: true });
});

app.delete("/me", async c => {
  const id = c.get("uid");
  await c.env.DB.batch(["saved", "test_sessions", "sessions"].map(t => c.env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(id))
    .concat(c.env.DB.prepare("DELETE FROM users WHERE id = ?").bind(id)));
  return c.json({ ok: true });
});

app.put("/me/saved/:type/:id", async c => {
  const { type, id } = c.req.param();
  const list = { careers: CAREERS, courses: COURSES, programs: PROGRAMS }[type as "careers"];
  if (!list?.some(x => x.id === id)) return bad(c, "없는 항목이에요", 404);
  await c.env.DB.prepare("INSERT OR IGNORE INTO saved (user_id, type, item_id) VALUES (?, ?, ?)").bind(c.get("uid"), type, id).run();
  return c.json({ ok: true });
});
app.delete("/me/saved/:type/:id", async c => {
  await c.env.DB.prepare("DELETE FROM saved WHERE user_id = ? AND type = ? AND item_id = ?").bind(c.get("uid"), c.req.param("type"), c.req.param("id")).run();
  return c.json({ ok: true });
});

const openSession = (c: C) => c.env.DB.prepare("SELECT * FROM test_sessions WHERE user_id = ? AND result IS NULL AND test_version = ? ORDER BY id DESC LIMIT 1")
  .bind(c.get("uid"), TEST_VERSION).first<TestRow>();
app.get("/tests/current", c => c.json({ count: QUESTIONS.length, minutes: 12 }));

app.post("/test-sessions", async c => {
  let row = await openSession(c);
  if (!row) {
    await c.env.DB.prepare("INSERT INTO test_sessions (user_id, test_version) VALUES (?, ?)").bind(c.get("uid"), TEST_VERSION).run();
    row = await openSession(c);
  }
  return c.json({ id: row!.id, answers: JSON.parse(row!.answers), questions: shuffled(row!.id), chapters: CHAPTERS });
});

app.put("/test-sessions/:id/answers/:qid", async c => {
  const q = QUESTIONS.find(x => x.id === c.req.param("qid"));
  const b = await c.req.json().catch(() => ({})) as Record<string, unknown>;
  if (!q || !validAnswer(q, b.answer)) return bad(c, "없는 선택지예요");
  const r = await c.env.DB.prepare("UPDATE test_sessions SET answers = json_set(answers, ?, ?) WHERE id = ? AND user_id = ? AND result IS NULL")
    .bind(`$.${q.id}`, b.answer as string, Number(c.req.param("id")), c.get("uid")).run();
  return r.meta.changes ? c.json({ ok: true }) : bad(c, "이미 끝났거나 없는 테스트예요", 404);
});

app.post("/test-sessions/:id/complete", async c => {
  const row = await c.env.DB.prepare("SELECT * FROM test_sessions WHERE id = ? AND user_id = ?").bind(Number(c.req.param("id")), c.get("uid")).first<TestRow>();
  if (!row) return bad(c, "없는 테스트예요", 404);
  if (!row.result) {
    const answers = JSON.parse(row.answers) as Record<string, string>;
    if (QUESTIONS.some(q => !answers[q.id])) return bad(c, "아직 답하지 않은 질문이 있어요");
    const u = await c.env.DB.prepare("SELECT fields FROM users WHERE id = ?").bind(c.get("uid")).first<{ fields: string }>();
    const result = buildResult(QUESTIONS, CAREERS, answers, JSON.parse(u!.fields), (Date.now() - Date.parse(row.created_at)) / 1000);
    await c.env.DB.prepare("UPDATE test_sessions SET result = ?, completed_at = ? WHERE id = ?").bind(JSON.stringify(result), new Date().toISOString(), row.id).run();
  }
  return c.json({ id: row.id });
});

app.notFound(c => c.json({ error: "없는 주소예요" }, 404));
app.onError((err, c) => {
  console.error(`[api] ${c.req.method} ${c.req.path} 500\n${describeError(err)}`);
  return c.json({ error: "잠시 뒤 다시 시도해 주세요" }, 500);
});

export default app;
