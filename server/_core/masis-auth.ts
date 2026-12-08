import { createHash, randomBytes } from "node:crypto";
import type { Response } from "express";

export const MASIS_SESSION_COOKIE = "__Host-masis_session";
export const MASIS_CSRF_COOKIE = "__Host-masis_csrf";
export const MASIS_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function createSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function setSessionCookie(res: Response, token: string) {
  res.cookie(MASIS_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
    maxAge: MASIS_SESSION_TTL_MS,
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(MASIS_SESSION_COOKIE, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: "/",
  });
}
