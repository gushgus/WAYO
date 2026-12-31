import { type RequestHandler, Router } from "express";
import { readProgram } from "./admin-programs.ts";
import type { AdminRepository } from "./admin-repository.ts";
import type { CareerRepository } from "./career-repository.ts";
import { HttpError } from "./errors.ts";
import { koreaToday } from "./program-select.ts";

const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user.role !== "admin") throw new HttpError(403, "FORBIDDEN", "관리자만 쓸 수 있어요");
  next();
};
const notFound = () => new HttpError(404, "NOT_FOUND", "없는 프로그램이에요");

/** 로그인 확인 뒤, /admin 아래에 붙인다. */
export function adminRoutes(repo: AdminRepository, careers: CareerRepository) {
  const router = Router();
  router.use(requireAdmin);
  const careerIds = async () => new Set((await careers.list()).map(c => c.id));

  router.get("/programs/:id", async (req, res) => {
    const program = await repo.find(req.params.id);
    if (!program) throw notFound();
    res.json(program);
  });

  router.post("/programs", async (req, res) => {
    res.status(201).json({ id: await repo.create(readProgram(req.body, await careerIds()), koreaToday()) });
  });

  // 아무 값도 보내지 않으면 내용은 그대로 두고 확인한 날짜만 오늘로 바꾼다.
  router.patch("/programs/:id", async (req, res) => {
    const ids = await careerIds();
    if (!await repo.update(req.params.id, old => readProgram(req.body, ids, old), koreaToday())) throw notFound();
    res.json({ id: req.params.id, checkedAt: koreaToday() });
  });

  router.get("/stale-items", async (req, res) => {
    const days = req.query.days ?? "30";
    if (typeof days !== "string" || !/^\d{1,4}$/.test(days)) throw new HttpError(400, "INVALID_QUERY", "days 는 숫자여야 해요");
    const today = koreaToday();
    const before = new Date(Date.parse(today) - Number(days) * 864e5).toISOString().slice(0, 10);
    res.json({ days: Number(days), ...await repo.stale(before, today) });
  });

  return router;
}
