import { publicProcedure, router } from "../_core/trpc";
import { recordVisitor } from "./service";
import { z } from "zod";

export const analyticsRouter = router({
  recordVisit: publicProcedure
    .input(z.object({ visitorKey: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/) }))
    .mutation(({ ctx, input }) => recordVisitor(input.visitorKey, ctx.user?.id ?? null)),
});
