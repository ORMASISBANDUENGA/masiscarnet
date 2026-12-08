import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { MASIS_SESSION_COOKIE } from "./_core/masis-auth";
import type { TrpcContext } from "./_core/context";

type CookieCall = {
  name: string;
  options: Record<string, unknown>;
};

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): {
  ctx: TrpcContext;
  clearedCookies: CookieCall[];
} {
  const clearedCookies: CookieCall[] = [];
  const csrfToken = "A".repeat(43);

  const user: AuthenticatedUser = {
    id: 1,
    openId: "sample-user",
    email: "sample@example.com",
    name: "Sample User",
    loginMethod: "masis",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    sessionTokenHash: null,
    req: {
      protocol: "https",
      headers: {
        cookie: `__Host-masis_csrf=${csrfToken}`,
        "x-masis-csrf": csrfToken,
      },
    } as unknown as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearedCookies.push({ name, options });
      },
    } as TrpcContext["res"],
  };

  return { ctx, clearedCookies };
}

describe("auth.logout", () => {
  it("clears the session cookie and reports success", async () => {
    const { ctx, clearedCookies } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.logout();

    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(MASIS_SESSION_COOKIE);
    expect(clearedCookies[0]?.options).toMatchObject({
      secure: true,
      sameSite: "none",
      httpOnly: true,
      path: "/",
    });
  });

  it("rejects a mutation when the double-submit CSRF token does not match", async () => {
    const { ctx } = createAuthContext();
    ctx.req.headers["x-masis-csrf"] = "B".repeat(43);
    const caller = appRouter.createCaller(ctx);
    await expect(caller.auth.logout()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});
