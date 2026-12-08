import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from "@shared/const";
import { initTRPC, TRPCError } from "@trpc/server";
import { timingSafeEqual } from "node:crypto";
import { parse } from "cookie";
import superjson from "superjson";
import type { TrpcContext } from "./context";
import { MASIS_CSRF_COOKIE } from "./masis-auth";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;

const requireCsrf = t.middleware(({ ctx, next, type }) => {
  if (type !== "mutation") return next();
  const cookieToken = parse(ctx.req.headers.cookie ?? "")[MASIS_CSRF_COOKIE];
  const headerValue = ctx.req.headers["x-masis-csrf"];
  const headerToken = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (
    !cookieToken ||
    !headerToken ||
    !/^[A-Za-z0-9_-]{43}$/.test(cookieToken) ||
    !/^[A-Za-z0-9_-]{43}$/.test(headerToken) ||
    !timingSafeEqual(Buffer.from(cookieToken), Buffer.from(headerToken))
  ) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Jeton de sécurité invalide. Actualisez la page puis réessayez.",
    });
  }
  return next();
});

const csrfProcedure = t.procedure.use(requireCsrf);
export const publicProcedure = csrfProcedure;

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = csrfProcedure.use(requireUser);

export const adminProcedure = csrfProcedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (!ctx.user || ctx.user.role !== "admin") {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  })
);
