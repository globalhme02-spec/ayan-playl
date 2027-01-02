import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { ENV } from "./_core/env";
import { hashPassword, isValidUsername, normalizeUsername, verifyPassword } from "./_core/password";
import { sdk } from "./_core/sdk";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { createStandaloneUser, getUserByUsername } from "./db";
import { adminRouter } from "./admin/router";
import { gamesRouter } from "./games/router";
import { paymentsRouter } from "./payments/router";
import { analyticsRouter } from "./analytics/router";

const credentialsInput = z.object({
  username: z.string().min(3).max(32),
  password: z.string().min(6).max(128),
});

const publicUser = (u: { id: number; openId: string; name: string | null; email: string | null; loginMethod: string | null; teamRole: string | null; role: "user" | "admin"; createdAt: Date; updatedAt: Date; lastSignedIn: Date }) => ({
  id: u.id,
  openId: u.openId,
  name: u.name,
  email: u.email,
  loginMethod: u.loginMethod,
  teamRole: u.teamRole,
  role: u.role,
  createdAt: u.createdAt,
  updatedAt: u.updatedAt,
  lastSignedIn: u.lastSignedIn,
});

async function issueSession(ctx: { req: Parameters<typeof getSessionCookieOptions>[0]; res: { cookie: (name: string, value: string, opts: object) => void } }, openId: string, name: string) {
  const token = await sdk.createSessionToken(openId, { name, expiresInMs: ONE_YEAR_MS });
  ctx.res.cookie(COOKIE_NAME, token, { ...getSessionCookieOptions(ctx.req), maxAge: ONE_YEAR_MS });
}

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  games: gamesRouter,
  payments: paymentsRouter,
  analytics: analyticsRouter,
  admin: adminRouter,
  auth: router({
    // Never return passwordHash (or the raw DB row) to the browser.
    me: publicProcedure.query(opts => (opts.ctx.user ? publicUser(opts.ctx.user) : null)),
    register: publicProcedure
      .input(credentialsInput)
      .mutation(async ({ ctx, input }) => {
        const username = normalizeUsername(input.username);
        if (!isValidUsername(username)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Username must be 3-32 characters: letters, numbers or underscore." });
        }
        if ((await getUserByUsername(username))) {
          throw new TRPCError({ code: "CONFLICT", message: "That username is already taken. Try Sign in instead." });
        }
        const passwordHash = await hashPassword(input.password);
        const role = ENV.adminUsername && username === ENV.adminUsername ? "admin" : "user";
        const { inserted } = await createStandaloneUser({
          openId: `local_${randomUUID()}`,
          username,
          passwordHash,
          name: username,
          role,
        });
        if (!inserted) {
          throw new TRPCError({ code: "CONFLICT", message: "That username is already taken. Try Sign in instead." });
        }
        const user = await getUserByUsername(username);
        if (!user) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Account created but sign-in failed. Please sign in." });
        await issueSession(ctx, user.openId, user.name || username);
        return publicUser(user);
      }),
    login: publicProcedure
      .input(credentialsInput)
      .mutation(async ({ ctx, input }) => {
        const username = normalizeUsername(input.username);
        const user = await getUserByUsername(username);
        const ok = user ? await verifyPassword(input.password, user.passwordHash) : false;
        if (!user || !ok) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid username or password." });
        }
        await issueSession(ctx, user.openId, user.name || username);
        return publicUser(user);
      }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
