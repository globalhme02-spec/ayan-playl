import { adminProcedure, router } from "../_core/trpc";
import {
  DEFAULT_ARCADE_SETTINGS,
  arcadeSettingsSchema,
  getArcadeSettingsForAdmin,
  saveArcadeSettings,
} from "../games/settings";

export const adminRouter = router({
  settings: router({
    read: adminProcedure.query(() => getArcadeSettingsForAdmin()),
    save: adminProcedure
      .input(arcadeSettingsSchema)
      .mutation(({ ctx, input }) => saveArcadeSettings(input, ctx.user.id)),
    reset: adminProcedure.mutation(({ ctx }) =>
      saveArcadeSettings(DEFAULT_ARCADE_SETTINGS, ctx.user.id),
    ),
  }),
});
