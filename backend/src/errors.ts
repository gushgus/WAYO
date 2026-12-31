import type { ErrorRequestHandler } from "express";

export class HttpError extends Error {
  status: number;
  code: string;
  extra: object;
  constructor(status: number, code: string, message: string, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

// error 는 지금 화면(src/api.ts)이 읽는 이름이다. 화면이 message 를 읽게 바뀌면 뺀다.
export const errorBody = (code: string, message: string) => ({ code, message, error: message });

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof HttpError) {
    res.status(err.status).json({ ...errorBody(err.code, err.message), ...err.extra });
  } else if (err?.status >= 400 && err?.status < 500) {
    res.status(err.status).json(errorBody("BAD_REQUEST", "요청 형식을 확인해 주세요"));
  } else {
    console.error(`[api] ${req.method} ${req.path}`, err);
    res.status(500).json(errorBody("INTERNAL", "잠시 뒤 다시 시도해 주세요"));
  }
};
