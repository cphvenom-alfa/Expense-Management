
// ============================================================
// src/server/api/routers/profile.ts
// ============================================================
import { user, auditLog as auditTable } from "@/server/db/schema";
import { eq, desc } from "drizzle-orm";
import z from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const profileRouter = createTRPCRouter({

  me: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.user.findFirst({
      where: eq(user.id, ctx.session.user.id),
      columns: {
        id: true, name: true, email: true, image: true, role: true,
        phone: true, businessName: true, businessType: true,
        address: true, currency: true, isActive: true,
      },
    });
  }),

  update: protectedProcedure
    .input(z.object({
      name:         z.string().min(1).max(100).optional(),
      phone:        z.string().max(20).optional(),
      businessName: z.string().max(100).optional(),
      businessType: z.string().max(100).optional(),
      address:      z.string().max(300).optional(),
      currency:     z.string().max(10).optional(),
      image:        z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.update(user)
        .set({ ...input, updatedAt: new Date() })
        .where(eq(user.id, ctx.session.user.id));
    }),

  auditLogs: protectedProcedure
    .input(z.object({ limit: z.number().default(50) }).optional())
    .query(async ({ ctx, input }) => {
      return ctx.db.query.auditLog.findMany({
        where: eq(auditTable.userId, ctx.session.user.id),
        orderBy: desc(auditTable.createdAt),
        limit: input?.limit ?? 50,
      });
    }),
});

