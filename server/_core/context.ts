import { randomBytes } from "node:crypto";
import { parse } from "cookie";
import { and, eq, gt } from "drizzle-orm";
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { masisSessions, users, type User } from "../../drizzle/schema";
import { getDb } from "../db";
import {
  hashSessionToken,
  MASIS_CSRF_COOKIE,
  MASIS_SESSION_COOKIE,
} from "./masis-auth";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  sessionTokenHash: string | null;
};

const validToken = (value: string | undefined): value is string =>
  Boolean(value && /^[A-Za-z0-9_-]{43}$/.test(value));

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  const cookies = parse(opts.req.headers.cookie ?? "");
  let csrfToken = cookies[MASIS_CSRF_COOKIE];
  if (!validToken(csrfToken)) {
    csrfToken = randomBytes(32).toString("base64url");
    opts.res.cookie(MASIS_CSRF_COOKIE, csrfToken, {
      httpOnly: false,
      secure: true,
      sameSite: "none",
      path: "/",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
  }

  const rawSessionToken = cookies[MASIS_SESSION_COOKIE];
  const sessionTokenHash = validToken(rawSessionToken)
    ? hashSessionToken(rawSessionToken)
    : null;
  let user: User | null = null;

  if (sessionTokenHash) {
    try {
      const db = await getDb();
      if (db) {
        const [session] = await db
          .select({ user: users })
          .from(masisSessions)
          .innerJoin(users, eq(masisSessions.userId, users.id))
          .where(
            and(
              eq(masisSessions.tokenHash, sessionTokenHash),
              gt(masisSessions.expiresAt, new Date())
            )
          )
          .limit(1);
        user = session?.user ?? null;
      }
    } catch {
      // Authentication is optional for public procedures; protected routes fail closed.
      user = null;
    }
  }

  return { req: opts.req, res: opts.res, user, sessionTokenHash };
}
