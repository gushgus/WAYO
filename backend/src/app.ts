import cookieParser from "cookie-parser";
import express from "express";
import type { ActivityRepository } from "./activity.ts";
import { type AuthDeps, authRoutes } from "./auth.ts";
import type { CareerRepository } from "./career-repository.ts";
import { errorHandler, HttpError } from "./errors.ts";
import type { MemberRepository } from "./member-repository.ts";
import { memberRoutes } from "./member.ts";
import type { TestRepository } from "./self-test/repository.ts";
import { testRoutes } from "./self-test/routes.ts";

export function createApp(deps: AuthDeps & { members: MemberRepository; careers: CareerRepository; tests: TestRepository; activities: ActivityRepository; trustProxy: number }) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", deps.trustProxy);
  app.use(express.json({ limit: "100kb" }), cookieParser());
  app.use((_req, res, next) => { res.set("cache-control", "no-store"); next(); });

  const auth = authRoutes(deps);
  app.use("/api/v1", auth.router, memberRoutes(deps.members, deps.careers, deps.tests, deps.activities, auth.requireUser, auth.requireConsent), testRoutes(deps.tests, deps.members, deps.careers, deps.activities));

  app.use(() => { throw new HttpError(404, "NOT_FOUND", "없는 주소예요"); });
  app.use(errorHandler);
  return app;
}
