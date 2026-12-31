import { createHash, randomBytes } from "node:crypto";
import { type CookieOptions, type RequestHandler, type Response, Router } from "express";
import { rateLimit } from "express-rate-limit";
import { jwtVerify, SignJWT } from "jose";
import type { AuthRepository, User } from "./auth-repository.ts";
import { CONSENTS, missingConsents } from "./consents.ts";
import { errorBody, HttpError } from "./errors.ts";
import type { VerifyGoogle } from "./google.ts";

const ACCESS_TTL = "1h";
const REFRESH_DAYS = 30;
const COOKIE = "wayo_refresh";

export type AuthDeps = { repo: AuthRepository; verifyGoogle: VerifyGoogle; googleClientId: string; jwtSecret: string; production: boolean };

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export function authRoutes({ repo, verifyGoogle, googleClientId, jwtSecret, production }: AuthDeps) {
  const key = new TextEncoder().encode(jwtSecret);
  const cookie: CookieOptions = { httpOnly: true, secure: production, sameSite: "lax", path: "/api/v1/auth" };
  const router = Router();

  async function startSession(res: Response, user: User, isNew: boolean) {
    const token = await new SignJWT().setProtectedHeader({ alg: "HS256" }).setSubject(String(user.id)).setIssuedAt().setExpirationTime(ACCESS_TTL).sign(key);
    const refresh = randomBytes(32).toString("base64url");
    await repo.saveRefreshToken(user.id, sha256(refresh), REFRESH_DAYS);
    res.cookie(COOKIE, refresh, { ...cookie, maxAge: REFRESH_DAYS * 864e5 });
    res.json({ token, isNew, needsProfile: user.needsProfile });
  }

  const requireUser: RequestHandler = async (req, res, next) => {
    const token = (req.headers.authorization ?? "").replace(/^Bearer /, "");
    const id = await jwtVerify(token, key, { algorithms: ["HS256"] }).then(r => Number(r.payload.sub), () => 0);
    const user = id ? await repo.findById(id) : null;
    if (!user) throw new HttpError(401, "UNAUTHORIZED", "로그인이 필요해요");
    res.locals.user = user;
    next();
  };

  /** 바뀐 안내에 아직 동의하지 않은 회원은 동의와 탈퇴, 로그아웃만 할 수 있다. */
  const requireConsent: RequestHandler = async (_req, res, next) => {
    const missing = missingConsents(await repo.consents(res.locals.user.id)).map(c => c.type);
    if (missing.length) throw new HttpError(403, "CONSENT_REQUIRED", "바뀐 안내를 확인하고 동의해 주세요", { missing });
    next();
  };

  const loginLimit = rateLimit({
    windowMs: 10 * 60_000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false,
    message: errorBody("TOO_MANY_REQUESTS", "잠시 뒤 다시 시도해 주세요"),
  });

  router.get("/config", (_req, res) => { res.json({ googleClientId }); });

  router.post("/auth/google", loginLimit, async (req, res) => {
    const { credential, agreed } = req.body ?? {};
    if (typeof credential !== "string" || !credential || credential.length > 4096) throw new HttpError(400, "BAD_REQUEST", "구글 로그인 정보가 없어요");
    const google = await verifyGoogle(credential);
    if (!google) throw new HttpError(401, "GOOGLE_INVALID", "구글 로그인을 확인하지 못했어요. 다시 시도해 주세요");

    let user = await repo.findByGoogleSub(google.sub);
    let isNew = false;
    if (!user) {
      if (agreed !== true) throw new HttpError(409, "CONSENT_REQUIRED", "필수 항목에 모두 동의해 주세요");
      isNew = await repo.createUser(google, CONSENTS);
      user = await repo.findByGoogleSub(google.sub);
      if (!user) throw new Error("가입한 회원을 찾지 못했어요");
    } else if (agreed === true) {
      // 로그인 화면에서 지금 안내에 동의하고 들어왔으니 다시 묻지 않는다.
      await repo.addConsents(user.id, missingConsents(await repo.consents(user.id)));
    }
    await startSession(res, user, isNew);
  });

  router.post("/auth/refresh", async (req, res) => {
    const old = req.cookies[COOKIE];
    const id = typeof old === "string" ? await repo.takeRefreshToken(sha256(old)) : null;
    const user = id ? await repo.findById(id) : null;
    if (!user) throw new HttpError(401, "UNAUTHORIZED", "다시 로그인해 주세요");
    await startSession(res, user, false);
  });

  // 로그인 시간이 지난 뒤에도 로그아웃은 되어야 하므로 쿠키만 본다.
  router.post("/auth/logout", async (req, res) => {
    const old = req.cookies[COOKIE];
    if (typeof old === "string") await repo.takeRefreshToken(sha256(old));
    res.clearCookie(COOKIE, cookie);
    res.json({ ok: true });
  });

  router.put("/me/consents", requireUser, async (req, res) => {
    const { agreed } = req.body ?? {};
    const missing = missingConsents(await repo.consents(res.locals.user.id));
    if (!Array.isArray(agreed) || missing.some(c => !agreed.includes(c.type))) {
      throw new HttpError(400, "CONSENT_REQUIRED", "필수 항목에 모두 동의해 주세요", { missing: missing.map(c => c.type) });
    }
    await repo.addConsents(res.locals.user.id, missing);
    res.json({ ok: true });
  });

  return { router, requireUser, requireConsent };
}
