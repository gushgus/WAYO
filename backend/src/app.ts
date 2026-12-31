import cookieParser from "cookie-parser";
import express from "express";
import type { ActivityRepository } from "./activity.ts";
import { adminRoutes } from "./admin.ts";
import type { AdminRepository } from "./admin-repository.ts";
import { type AuthDeps, authRoutes } from "./auth.ts";
import type { CareerRepository } from "./career-repository.ts";
import { errorHandler, HttpError } from "./errors.ts";
import { FIELDS, PROGRAM_FIELDS } from "./fields.ts";
import type { MemberRepository } from "./member-repository.ts";
import { memberRoutes } from "./member.ts";
import type { TestRepository } from "./self-test/repository.ts";
import { testRoutes } from "./self-test/routes.ts";
import { viewRoutes } from "./views.ts";

export function createApp(deps: AuthDeps & { members: MemberRepository; careers: CareerRepository; tests: TestRepository; activities: ActivityRepository; admin: AdminRepository; trustProxy: number; screenDir?: string }) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", deps.trustProxy);
  app.use(express.json({ limit: "100kb" }), cookieParser());
  app.use((_req, res, next) => { res.set("cache-control", "no-store"); next(); });

  const auth = authRoutes(deps);
  app.get("/api/v1/fields", async (_req, res) => {
    const named = (names: string[]) => names.map(name => ({ id: name, name }));
    const careers = await deps.careers.list();
    const of = (kind: string) => named([...new Set(careers.filter(c => c.kind === kind).map(c => c.field))].sort((a, b) => a.localeCompare(b, "ko")));
    res.json({ fields: named(FIELDS), programFields: named(PROGRAM_FIELDS), jobFields: of("job"), majorFields: of("major") });
  });
  app.use("/api/v1", auth.router, memberRoutes(deps.members, deps.careers, deps.tests, deps.activities, auth.requireUser, auth.requireConsent), testRoutes(deps.tests, deps.members, deps.careers, deps.activities), viewRoutes(deps.members, deps.careers, deps.tests));
  app.use("/api/v1/admin", adminRoutes(deps.admin, deps.careers));

  // 서버에 올렸을 때는 빌드한 화면도 여기서 보여준다. /api 가 아닌 주소는 화면이 알아서 나눈다.
  const { screenDir } = deps;
  if (screenDir) {
    app.use(express.static(screenDir));
    app.get(/^\/(?!api(\/|$))/, (_req, res) => { res.sendFile("index.html", { root: screenDir }); });
  }

  app.use(() => { throw new HttpError(404, "NOT_FOUND", "없는 주소예요"); });
  app.use(errorHandler);
  return app;
}
