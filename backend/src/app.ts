import cookieParser from "cookie-parser";
import express from "express";
import { type AuthDeps, authRoutes } from "./auth.ts";
import { errorHandler, HttpError } from "./errors.ts";
import type { MemberRepository } from "./member-repository.ts";
import { memberRoutes } from "./member.ts";

export function createApp(deps: AuthDeps & { members: MemberRepository; trustProxy: number }) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", deps.trustProxy);
  app.use(express.json({ limit: "100kb" }), cookieParser());
  app.use((_req, res, next) => { res.set("cache-control", "no-store"); next(); });

  const auth = authRoutes(deps);
  app.use("/api/v1", auth.router, memberRoutes(deps.members, auth.requireUser));

  app.use(() => { throw new HttpError(404, "NOT_FOUND", "없는 주소예요"); });
  app.use(errorHandler);
  return app;
}
