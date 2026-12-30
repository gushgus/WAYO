import { readFileSync } from "node:fs";
import { type RequestHandler, Router } from "express";
import type { User } from "./auth-repository.ts";
import { HttpError } from "./errors.ts";
import type { MemberRepository, SavedType } from "./member-repository.ts";

// 화면의 src/types.ts 와 같은 목록이다.
const GRADES = ["중1", "중2", "중3", "고1", "고2", "고3"];
const FIELDS = ["기술", "디자인", "과학", "음악", "글과 말", "사람과 마음", "자연", "운동", "경제", "아직 모르겠어요"];
const WORRIES = ["내가 뭘 잘하는지 모르겠어요", "관심은 있는데 어떤 직업인지 몰라요", "주변의 기대와 내 생각이 달라요", "경험해 볼 기회가 부족해요"];

// 직업·전공·교육 과정은 확정 자료가 오기 전까지 화면에서 쓰던 예시(지어낸 자료)를 그대로 보낸다.
type Item = { id: string };
const sample = JSON.parse(readFileSync(new URL("../data/sample-catalog.json", import.meta.url), "utf8")) as { careers: Item[]; courses: Item[] };

const koreaToday = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);

export function memberRoutes(repo: MemberRepository, requireUser: RequestHandler) {
  const router = Router();
  router.use(requireUser);

  router.get("/me", async (_req, res) => {
    const user = res.locals.user as User;
    const [profile, saved] = await Promise.all([repo.profile(user.id), repo.saved(user.id)]);
    // tests, inProgress: 테스트 기능을 만들기 전이라 늘 비어 있다.
    res.json({ ...user, profile: { id: user.id, name: user.name, ...profile }, saved, tests: [], inProgress: false });
  });

  router.put("/me/profile", async (req, res) => {
    const { grade, fields = [], worry = "" } = req.body ?? {};
    if (!GRADES.includes(grade)) throw new HttpError(400, "INVALID_GRADE", "학년을 골라 주세요");
    if (!Array.isArray(fields) || fields.some(f => !FIELDS.includes(f))) throw new HttpError(400, "INVALID_FIELDS", "관심 분야를 다시 골라 주세요");
    if (worry !== "" && !WORRIES.includes(worry)) throw new HttpError(400, "INVALID_WORRY", "고민을 다시 골라 주세요");
    await repo.saveProfile(res.locals.user.id, { grade, fields: [...new Set<string>(fields)], worry });
    res.json({ ok: true });
  });

  router.delete("/me", async (_req, res) => {
    await repo.deleteUser(res.locals.user.id);
    res.json({ ok: true });
  });

  router.get("/catalog", async (_req, res) => {
    res.json({ ...sample, programs: await repo.programs(), today: koreaToday() });
  });

  router.put("/me/saved/:type/:id", async (req, res) => {
    const { type, id } = req.params;
    const list: Item[] = type === "careers" || type === "courses" ? sample[type] : type === "programs" ? await repo.programs() : [];
    if (!list.some(x => x.id === id)) throw new HttpError(404, "NOT_FOUND", "없는 항목이에요");
    await repo.save(res.locals.user.id, type as SavedType, id);
    res.json({ ok: true });
  });
  router.delete("/me/saved/:type/:id", async (req, res) => {
    await repo.unsave(res.locals.user.id, req.params.type as SavedType, req.params.id);
    res.json({ ok: true });
  });

  return router;
}
