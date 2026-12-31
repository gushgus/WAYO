import { Router } from "express";
import type { ActivityRepository } from "../activity.ts";
import type { CareerRepository } from "../career-repository.ts";
import { HttpError } from "../errors.ts";
import type { MemberRepository } from "../member-repository.ts";
import { CHAPTERS, QUESTIONS, shuffled, TEST_VERSION, validAnswer } from "./questions.ts";
import type { TestRepository } from "./repository.ts";
import { buildResult } from "./score.ts";

/** 로그인 확인 뒤에 붙인다. */
export function testRoutes(tests: TestRepository, members: MemberRepository, careers: CareerRepository, activities: ActivityRepository) {
  const router = Router();
  const find = async (userId: number, id: string) => {
    const session = await tests.find(userId, Number(id) || 0, TEST_VERSION);
    if (!session) throw new HttpError(404, "NOT_FOUND", "없는 테스트예요");
    return session;
  };

  router.get("/tests/current", (_req, res) => { res.json({ count: QUESTIONS.length, minutes: 12 }); });

  router.post("/test-sessions", async (_req, res) => {
    const { id, isNew } = await tests.open(res.locals.user.id, TEST_VERSION);
    if (isNew) await activities.log(res.locals.user.id, "test_start", "test", String(id));
    res.json({ id, answers: await tests.answers(id), questions: shuffled(id), chapters: CHAPTERS });
  });

  // 새로 만들지는 않는다.
  router.get("/test-sessions/current", async (_req, res) => {
    const id = await tests.current(res.locals.user.id, TEST_VERSION);
    if (!id) throw new HttpError(404, "NO_CURRENT_TEST", "하던 테스트가 없어요");
    res.json({ id, answers: await tests.answers(id), questions: shuffled(id), chapters: CHAPTERS });
  });

  router.get("/test-sessions", async (_req, res) => {
    const { tests: done } = await tests.history(res.locals.user.id, TEST_VERSION);
    res.json({ items: done.map(({ id, completed_at, result }) => ({ id, completed_at, headline: result.headline, keywords: result.keywords })) });
  });

  router.get("/test-sessions/:id/result", async (req, res) => {
    const session = await find(res.locals.user.id, req.params.id);
    if (!session.result) throw new HttpError(409, "TEST_INCOMPLETE", "아직 끝내지 않은 테스트예요");
    res.json({ id: Number(req.params.id), completed_at: session.completed_at, result: session.result });
  });

  router.put("/test-sessions/:id/answers/:qid", async (req, res) => {
    const question = QUESTIONS.find(q => q.id === req.params.qid);
    const answer = req.body?.answer;
    if (!question || !validAnswer(question, answer)) throw new HttpError(400, "INVALID_ANSWER", "없는 선택지예요");
    if ((await find(res.locals.user.id, req.params.id)).done) throw new HttpError(409, "TEST_COMPLETED", "이미 끝난 테스트예요");
    await tests.answer(Number(req.params.id), question.id, answer);
    res.json({ ok: true });
  });

  router.post("/test-sessions/:id/complete", async (req, res) => {
    const userId = res.locals.user.id, id = Number(req.params.id);
    const session = await find(userId, req.params.id);
    if (!session.done) {
      const [answers, profile, careerList] = await Promise.all([tests.answers(id), members.profile(userId), careers.list()]);
      if (QUESTIONS.some(q => !answers[q.id])) throw new HttpError(400, "TEST_INCOMPLETE", "아직 답하지 않은 질문이 있어요");
      const result = buildResult(QUESTIONS, careerList, answers, profile.fields, session.seconds);
      if (await tests.complete(id, result)) await activities.log(userId, "test_complete", "test", String(id));
    }
    res.json({ id });
  });

  return router;
}
