// 화면별로 필요한 만큼만 주는 조회 API. 로그인 확인 뒤에 붙인다.
import { Router } from "express";
import { type CareerRepository, toPublic } from "./career-repository.ts";
import { envMatch } from "./env-match.ts";
import { HttpError } from "./errors.ts";
import { GRADES } from "./fields.ts";
import type { MemberRepository } from "./member-repository.ts";
import { filterPrograms, koreaToday, programStatus, recommendPrograms, type Status, similarPrograms } from "./program-select.ts";
import { TEST_VERSION } from "./self-test/questions.ts";
import type { TestRepository } from "./self-test/repository.ts";

type Query = Record<string, unknown>;
const bad = (message: string) => new HttpError(400, "INVALID_QUERY", message);
const text = (query: Query, key: string): string | undefined => {
  const v = query[key];
  if (v === undefined || v === "") return undefined;
  if (typeof v !== "string" || v.length > 100) throw bad(`${key} 값을 확인해 주세요`);
  return v;
};
const oneOf = <T extends string>(query: Query, key: string, values: readonly T[]): T | undefined => {
  const v = text(query, key);
  if (v !== undefined && !values.includes(v as T)) throw bad(`${key} 는 ${values.join(", ")} 가운데 하나예요`);
  return v as T | undefined;
};
const number = (query: Query, key: string) => {
  const v = text(query, key);
  if (v !== undefined && !/^\d{1,9}$/.test(v)) throw bad(`${key} 는 숫자여야 해요`);
  return v === undefined ? undefined : Number(v);
};

/** cursor 는 앞 장의 마지막 항목 id. 더 없으면 nextCursor 가 null 이다. */
function page<T extends { id: string }>(list: T[], query: Query) {
  const cursor = text(query, "cursor"), limit = Math.min(Math.max(number(query, "limit") ?? 20, 1), 100);
  const at = cursor ? list.findIndex(x => x.id === cursor) : -1;
  if (cursor && at < 0) throw new HttpError(400, "INVALID_CURSOR", "목록이 바뀌었어요. 처음부터 다시 불러와 주세요");
  const items = list.slice(at + 1, at + 1 + limit);
  return { items, total: list.length, nextCursor: at + 1 + limit < list.length ? items.at(-1)!.id : null };
}

export function viewRoutes(repo: MemberRepository, careers: CareerRepository, tests: TestRepository) {
  const router = Router();
  const latest = async (userId: number) => (await tests.history(userId, TEST_VERSION)).tests[0];
  const careerMap = async () => new Map((await careers.list()).map(c => [c.id, toPublic(c)]));
  type Picks = { id: string; reasons: string[] }[];
  const join = (map: Awaited<ReturnType<typeof careerMap>>, picks: Picks = []) =>
    picks.flatMap(r => { const c = map.get(r.id); return c ? [{ ...c, reasons: r.reasons }] : []; });

  router.get("/home", async (_req, res) => {
    const id = res.locals.user.id;
    const [{ tests: done, inProgress }, saved, map] = await Promise.all([tests.history(id, TEST_VERSION), repo.saved(id), careerMap()]);
    const result = done[0]?.result;
    res.json({
      next: inProgress ? "continue_test" : result ? "careers" : "start_test",
      headline: result?.headline ?? null, keywords: result?.keywords ?? [],
      recommendations: join(map, result?.recommendations).slice(0, 3),
      recentSaved: saved.careers.flatMap(x => map.get(x) ?? []).slice(0, 2),
    });
  });

  router.get("/me/recommendations", async (req, res) => {
    const kind = oneOf(req.query, "kind", ["job", "major"]);
    const [test, map] = await Promise.all([latest(res.locals.user.id), careerMap()]);
    const of = (picks?: Picks) => join(map, picks).filter(c => !kind || c.kind === kind);
    res.json({ testId: test?.id ?? null, recommendations: of(test?.result.recommendations), surprise: of(test?.result.surprise) });
  });

  router.get("/careers", async (req, res) => {
    const kind = oneOf(req.query, "kind", ["job", "major"]), field = text(req.query, "fieldId");
    const plain = (s: string) => s.replace(/\s/g, "").toLowerCase();
    const q = plain(text(req.query, "q") ?? "");
    const list = (await careers.list()).filter(c => (!kind || c.kind === kind) && (!field || c.field === field || c.interests?.includes(field)) && plain(c.name + c.summary).includes(q));
    const { items, ...rest } = page(list, req.query);
    res.json({ items: items.map(toPublic), ...rest });
  });

  router.get("/me/saved", async (req, res) => {
    const type = oneOf(req.query, "type", ["career", "program"]);
    if (!type) throw bad("type 은 career, program 가운데 하나예요");
    const saved = await repo.saved(res.locals.user.id);
    const map: Map<string, unknown> = type === "career" ? await careerMap() : new Map((await repo.programs()).map(p => [p.id, p]));
    res.json({ items: saved[type === "career" ? "careers" : "programs"].flatMap(id => map.get(id) ?? []) });
  });

  router.get("/programs", async (req, res) => {
    const online = oneOf(req.query, "online", ["true", "false"]);
    const filter = {
      q: text(req.query, "q"), field: text(req.query, "fieldId"), category: text(req.query, "category"), country: text(req.query, "country"),
      online: online === undefined ? undefined : online === "true", maxCost: number(req.query, "maxCostKrw"), grade: oneOf(req.query, "grade", GRADES),
      status: oneOf<Status>(req.query, "status", ["open", "soon", "closed"]) as Status | undefined,
    };
    const today = koreaToday();
    const [programs, test] = await Promise.all([repo.programs(), latest(res.locals.user.id)]);
    const { items, ...rest } = page(filterPrograms(programs, filter, today), req.query);
    res.json({ items: items.map(p => ({ ...p, status: programStatus(p, today), match: envMatch(test?.result.env, p.env) })), ...rest });
  });

  router.get("/me/program-recommendations", async (_req, res) => {
    const id = res.locals.user.id;
    const [programs, test, profile, map] = await Promise.all([repo.programs(), latest(id), repo.profile(id), careerMap()]);
    res.json({ testId: test?.id ?? null, items: recommendPrograms(programs, test?.result, profile.grade, x => map.get(x)?.name, koreaToday()) });
  });

  router.get("/programs/:id", async (req, res) => {
    const id = res.locals.user.id, today = koreaToday();
    const [programs, test, profile] = await Promise.all([repo.programs(), latest(id), repo.profile(id)]);
    const program = programs.find(p => p.id === req.params.id);
    if (!program) throw new HttpError(404, "NOT_FOUND", "없는 프로그램이에요");
    const status = programStatus(program, today);
    res.json({ ...program, status, match: envMatch(test?.result.env, program.env), similar: status === "closed" ? similarPrograms(program, programs, today, profile.grade) : [] });
  });

  return router;
}
