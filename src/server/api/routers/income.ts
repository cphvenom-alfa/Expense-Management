
// ============================================================
// src/server/api/routers/income.ts
// ============================================================
import { income, auditLog as al } from "@/server/db/schema";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import { TRPCError } from "@trpc/server";
import { gte, lte } from "drizzle-orm";
import { and, eq, desc } from "drizzle-orm";
import z from "zod";

const INC_CATS   = ["sales","services","investment","loan","grant","refund","other"] as const;
const PAY_MODES  = ["cash","upi","card","bank_transfer","cheque","other"] as const;

export const incomeRouter = createTRPCRouter({

  create: protectedProcedure
    .input(z.object({
      date:        z.string(),
      category:    z.enum(INC_CATS),
      amount:      z.number().positive(),
      description: z.string().optional(),
      source:      z.string().optional(),
      paymentMode: z.enum(PAY_MODES).default("cash"),
      invoiceUrl:  z.string().optional(),
      tags:        z.array(z.string()).default([]),
      notes:       z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const [inc] = await ctx.db.insert(income).values({
        ...input,
        userId: ctx.session.user.id,
        date:   new Date(input.date),
      }).returning();

      await ctx.db.insert(al).values({
        userId:   ctx.session.user.id,
        action:   "CREATE",
        entity:   "income",
        entityId: inc!.id,
        newValue: JSON.stringify({ amount: input.amount, category: input.category }),
      });
      return inc;
    }),

  update: protectedProcedure
    .input(z.object({
      id:          z.string().uuid(),
      date:        z.string().optional(),
      category:    z.enum(INC_CATS).optional(),
      amount:      z.number().positive().optional(),
      description: z.string().optional(),
      source:      z.string().optional(),
      paymentMode: z.enum(PAY_MODES).optional(),
      notes:       z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.income.findFirst({
        where: and(eq(income.id, input.id), eq(income.userId, ctx.session.user.id)),
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      const { id, date, ...data } = input;
      await ctx.db.update(income)
        .set({ ...data, date: date ? new Date(date) : undefined, updatedAt: new Date() })
        .where(eq(income.id, id));
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.income.findFirst({
        where: and(eq(income.id, input.id), eq(income.userId, ctx.session.user.id)),
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.update(income)
        .set({ status: "deleted", updatedAt: new Date() })
        .where(eq(income.id, input.id));
    }),

  list: protectedProcedure
    .input(z.object({
      from:     z.string().optional(),
      to:       z.string().optional(),
      category: z.enum(INC_CATS).optional(),
      limit:    z.number().default(50),
      offset:   z.number().default(0),
    }).optional())
    .query(async ({ ctx, input }) => {
      const filters: any[] = [
        eq(income.userId, ctx.session.user.id),
        eq(income.status, "active"),
      ];
      if (input?.from)     filters.push(gte(income.date,     new Date(input.from)));
      if (input?.to)       filters.push(lte(income.date,     new Date(input.to)));
      if (input?.category) filters.push(eq(income.category,  input.category));

      return ctx.db.query.income.findMany({
        where: and(...filters),
        orderBy: desc(income.date),
        limit:  input?.limit  ?? 50,
        offset: input?.offset ?? 0,
      });
    }),

  summary: protectedProcedure
    .input(z.object({ from: z.string(), to: z.string() }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db.query.income.findMany({
        where: and(
          eq(income.userId,  ctx.session.user.id),
          eq(income.status,  "active"),
          gte(income.date,   new Date(input.from)),
          lte(income.date,   new Date(input.to)),
        ),
        columns: { category: true, amount: true, date: true },
      });
      const total = rows.reduce((s, r) => s + r.amount, 0);
      const byCategory: Record<string, number> = {};
      for (const r of rows) {
        byCategory[r.category] = (byCategory[r.category] ?? 0) + r.amount;
      }
      return { total, byCategory, count: rows.length };
    }),

  dailyTotals: protectedProcedure
    .input(z.object({ from: z.string(), to: z.string() }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db.query.income.findMany({
        where: and(
          eq(income.userId, ctx.session.user.id),
          eq(income.status, "active"),
          gte(income.date,  new Date(input.from)),
          lte(income.date,  new Date(input.to)),
        ),
        columns: { date: true, amount: true },
        orderBy: income.date,
      });
      const daily: Record<string, number> = {};
      for (const r of rows) {
        const key = r.date.toISOString().split("T")[0]!;
        daily[key] = (daily[key] ?? 0) + r.amount;
      }
      return daily;
    }),
});

