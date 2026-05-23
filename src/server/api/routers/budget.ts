
// ============================================================
// src/server/api/routers/budget.ts
// ============================================================
import { budget, expense } from "@/server/db/schema";
import { gte, lte } from "drizzle-orm";
import { and, eq } from "drizzle-orm";
import z from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";

const BUDGET_CATS = ["salary","rent","inventory","transport","utilities","marketing","maintenance","taxes","insurance","office","food","travel","miscellaneous"] as const;

export const budgetRouter = createTRPCRouter({

  list: protectedProcedure
    .input(z.object({ year: z.number(), month: z.number().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const filters: any[] = [
        eq(budget.userId,   ctx.session.user.id),
        eq(budget.isActive, true),
      ];
      if (input?.year)  filters.push(eq(budget.year,  input.year));
      if (input?.month) filters.push(eq(budget.month, input.month));
      return ctx.db.query.budget.findMany({ where: and(...filters) });
    }),

  create: protectedProcedure
    .input(z.object({
      name:     z.string().min(1),
      category: z.enum(BUDGET_CATS).optional(),
      period:   z.enum(["monthly","yearly"]).default("monthly"),
      amount:   z.number().positive(),
      year:     z.number().int(),
      month:    z.number().int().min(1).max(12).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const [b] = await ctx.db.insert(budget).values({
        ...input,
        userId: ctx.session.user.id,
      }).returning();
      return b;
    }),

  update: protectedProcedure
    .input(z.object({
      id:     z.string().uuid(),
      name:   z.string().optional(),
      amount: z.number().positive().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      await ctx.db.update(budget)
        .set({ ...data, updatedAt: new Date() })
        .where(and(eq(budget.id, id), eq(budget.userId, ctx.session.user.id)));
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.update(budget)
        .set({ isActive: false, updatedAt: new Date() })
        .where(and(eq(budget.id, input.id), eq(budget.userId, ctx.session.user.id)));
    }),

  // Usage: compares budget vs actual spending for a given month/year
  usage: protectedProcedure
    .input(z.object({ year: z.number(), month: z.number() }))
    .query(async ({ ctx, input }) => {
      const budgets = await ctx.db.query.budget.findMany({
        where: and(
          eq(budget.userId,   ctx.session.user.id),
          eq(budget.isActive, true),
          eq(budget.year,     input.year),
        ),
      });

      const startOfMonth = new Date(input.year, input.month - 1, 1);
      const endOfMonth   = new Date(input.year, input.month,     0, 23, 59, 59);

      const expenses = await ctx.db.query.expense.findMany({
        where: and(
          eq(expense.userId, ctx.session.user.id),
          eq(expense.status, "active"),
          gte(expense.date,  startOfMonth),
          lte(expense.date,  endOfMonth),
        ),
        columns: { category: true, amount: true },
      });

      const spent: Record<string, number> = {};
      let totalSpent = 0;
      for (const e of expenses) {
        spent[e.category] = (spent[e.category] ?? 0) + e.amount;
        totalSpent += e.amount;
      }

      return budgets.map(b => ({
        ...b,
        spent:     b.category ? (spent[b.category] ?? 0) : totalSpent,
        remaining: b.amount - (b.category ? (spent[b.category] ?? 0) : totalSpent),
        pct:       Math.min(((b.category ? (spent[b.category] ?? 0) : totalSpent) / b.amount) * 100, 100),
      }));
    }),
});

