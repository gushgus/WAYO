import { type RequestHandler, Router } from "express";
import type { ActivityRepository } from "./activity.ts";
import type { User } from "./auth-repository.ts";
import { type CareerRepository, toPublic } from "./career-repository.ts";
import { envMatch } from "./env-match.ts";
import { HttpError } from "./errors.ts";
import { FIELDS, GRADES } from "./fields.ts";
import type { MemberRepository, SavedType } from "./member-repository.ts";
import { koreaToday } from "./program-select.ts";
import { TEST_VERSION } from "./self-test/questions.ts";
import type { TestRepository } from "./self-test/repository.ts";

const WORRIES = ["내가 뭘 잘하는지 모르겠어요", "관심은 있는데 어떤 직업인지 몰라요", "주변의 기대와 내 생각이 달라요", "경험해 볼 기회가 부족해요"];

export function memberRoutes(repo: MemberRepository, careers: CareerRepository, tests: TestRepository, activities: ActivityRepository, requireUser: RequestHandler, requireConsent: RequestHandler) {
  const router = Router();
  router.use(requireUser);

  // 바뀐 안내에 동의하지 않아도 탈퇴는 할 수 있어야 한다. 이 아래는 모두 동의가 필요하다.
  router.delete("/me", async (_req, res) => {
    await repo.deleteUser(res.locals.user.id);
    res.json({ ok: true });
  });
  router.use(requireConsent);

  const checkItem = async (type: string, id: string) => {
    const list: { id: string }[] = type === "careers" ? await careers.list() : type === "programs" ? await repo.programs() : [];
    if (!list.some(x => x.id === id)) throw new HttpError(404, "NOT_FOUND", "없는 항목이에요");
    return type as SavedType;
  };

  router.get("/me", async (_req, res) => {
    const user = res.locals.user as User;
    const [profile, saved, history, recent] = await Promise.all([repo.profile(user.id), repo.saved(user.id), tests.history(user.id, TEST_VERSION), activities.recent(user.id)]);
    res.json({ ...user, profile: { id: user.id, name: user.name, ...profile }, saved, ...history, recent });
  });

  router.put("/me/profile", async (req, res) => {
    const { grade, fields = [], worry = "" } = req.body ?? {};
    if (!GRADES.includes(grade)) throw new HttpError(400, "INVALID_GRADE", "학년을 골라 주세요");
    if (!Array.isArray(fields) || fields.some(f => !FIELDS.includes(f))) throw new HttpError(400, "INVALID_FIELDS", "관심 분야를 다시 골라 주세요");
    if (worry !== "" && !WORRIES.includes(worry)) throw new HttpError(400, "INVALID_WORRY", "고민을 다시 골라 주세요");
    await repo.saveProfile(res.locals.user.id, { grade, fields: [...new Set<string>(fields)], worry });
    res.json({ ok: true });
  });

  router.get("/catalog", async (_req, res) => {
    const [careerList, programs, countries, { tests: done }] = await Promise.all([careers.list(), repo.programs(), repo.countries(), tests.history(res.locals.user.id, TEST_VERSION)]);
    const env = done[0]?.result.env;
    res.json({ careers: careerList.map(toPublic), countries, programs: programs.map(p => ({ ...p, match: envMatch(env, p.env) })), today: koreaToday() });
  });

  // 직업·전공의 긴 내용은 목록에 넣지 않고 상세를 열 때 준다.
  router.get("/careers/:id", async (req, res) => {
    const career = await careers.find(req.params.id);
    if (!career) throw new HttpError(404, "NOT_FOUND", "없는 진로예요");
    const result = (await tests.history(res.locals.user.id, TEST_VERSION)).tests[0]?.result;
    const mine = [...(result?.recommendations ?? []), ...(result?.surprise ?? [])].find(r => r.id === career.id);
    res.json({ ...toPublic(career), reasons: mine?.reasons ?? [] });
  });

  router.put("/me/saved/:type/:id", async (req, res) => {
    const { id } = req.params, type = await checkItem(req.params.type, id);
    await repo.save(res.locals.user.id, type, id);
    await activities.log(res.locals.user.id, "save", type, id);
    res.json({ ok: true });
  });
  router.delete("/me/saved/:type/:id", async (req, res) => {
    const { id } = req.params, type = await checkItem(req.params.type, id);
    await repo.unsave(res.locals.user.id, type, id);
    await activities.log(res.locals.user.id, "unsave", type, id);
    res.json({ ok: true });
  });

  // 화면만 아는 행동(상세 보기, 신청 페이지 열기)을 받는다. 저장과 테스트는 서버가 직접 남긴다.
  router.post("/me/activities", async (req, res) => {
    const { action, type, id } = req.body ?? {};
    if (action !== "view" && action !== "apply_click") throw new HttpError(400, "INVALID_ACTION", "남길 수 없는 활동이에요");
    await activities.log(res.locals.user.id, action, await checkItem(type, id), id);
    res.json({ ok: true });
  });

  return router;
}
