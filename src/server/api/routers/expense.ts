// ============================================================
// src/server/api/routers/expense.ts
// ============================================================
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { expense, recurringExpense, auditLog } from "@/server/db/schema";
import { and, eq, gte, lte, desc, between, sql, sum } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

const EXPENSE_CATS = ["salary","rent","inventory","transport","utilities","marketing","maintenance","taxes","insurance","office","food","travel","miscellaneous"] as const;
const PAYMENT_MODES = ["cash","upi","card","bank_transfer","cheque","other"] as const;

export const expenseRouter = createTRPCRouter({

  // ── Create ────────────────────────────────────────────────
  create: protectedProcedure
    .input(z.object({
      date:        z.string(),
      category:    z.enum(EXPENSE_CATS),
      amount:      z.number().positive(),
      description: z.string().optional(),
      paymentMode: z.enum(PAYMENT_MODES).default("cash"),
      vendor:      z.string().optional(),
      receiptUrl:  z.string().optional(),
      tags:        z.array(z.string()).default([]),
      notes:       z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const [exp] = await ctx.db.insert(expense).values({
        ...input,
        userId: ctx.session.user.id,
        date:   new Date(input.date),
      }).returning();

      await ctx.db.insert(auditLog).values({
        userId:   ctx.session.user.id,
        action:   "CREATE",
        entity:   "expense",
        entityId: exp!.id,
        newValue: JSON.stringify({ amount: input.amount, category: input.category }),
      });

      return exp;
    }),

  // ── Update ────────────────────────────────────────────────
  update: protectedProcedure
    .input(z.object({
      id:          z.string().uuid(),
      date:        z.string().optional(),
      category:    z.enum(EXPENSE_CATS).optional(),
      amount:      z.number().positive().optional(),
      description: z.string().optional(),
      paymentMode: z.enum(PAYMENT_MODES).optional(),
      vendor:      z.string().optional(),
      receiptUrl:  z.string().optional(),
      tags:        z.array(z.string()).optional(),
      notes:       z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.expense.findFirst({
        where: and(eq(expense.id, input.id), eq(expense.userId, ctx.session.user.id)),
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });

      const { id, date, ...data } = input;
      await ctx.db.update(expense)
        .set({ ...data, date: date ? new Date(date) : undefined, updatedAt: new Date() })
        .where(eq(expense.id, id));

      await ctx.db.insert(auditLog).values({
        userId:   ctx.session.user.id,
        action:   "UPDATE",
        entity:   "expense",
        entityId: id,
        oldValue: JSON.stringify({ amount: existing.amount }),
        newValue: JSON.stringify(data),
      });
    }),

  // ── Soft delete ───────────────────────────────────────────
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.expense.findFirst({
        where: and(eq(expense.id, input.id), eq(expense.userId, ctx.session.user.id)),
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.update(expense)
        .set({ status: "deleted", updatedAt: new Date() })
        .where(eq(expense.id, input.id));
      await ctx.db.insert(auditLog).values({
        userId:   ctx.session.user.id,
        action:   "DELETE",
        entity:   "expense",
        entityId: input.id,
      });
    }),

  // ── List with filters ─────────────────────────────────────
  list: protectedProcedure
    .input(z.object({
      from:        z.string().optional(),
      to:          z.string().optional(),
      category:    z.enum(EXPENSE_CATS).optional(),
      paymentMode: z.enum(PAYMENT_MODES).optional(),
      limit:       z.number().default(50),
      offset:      z.number().default(0),
    }).optional())
    .query(async ({ ctx, input }) => {
      const filters: any[] = [
        eq(expense.userId, ctx.session.user.id),
        eq(expense.status, "active"),
      ];
      if (input?.from) filters.push(gte(expense.date, new Date(input.from)));
      if (input?.to)   filters.push(lte(expense.date, new Date(input.to)));
      if (input?.category)    filters.push(eq(expense.category,    input.category));
      if (input?.paymentMode) filters.push(eq(expense.paymentMode, input.paymentMode));

      return ctx.db.query.expense.findMany({
        where: and(...filters),
        orderBy: desc(expense.date),
        limit:  input?.limit  ?? 50,
        offset: input?.offset ?? 0,
      });
    }),

  // ── Summary: totals by period ─────────────────────────────
  summary: protectedProcedure
    .input(z.object({ from: z.string(), to: z.string() }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db.query.expense.findMany({
        where: and(
          eq(expense.userId, ctx.session.user.id),
          eq(expense.status, "active"),
          gte(expense.date, new Date(input.from)),
          lte(expense.date, new Date(input.to)),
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

  // ── Daily totals for chart ────────────────────────────────
  dailyTotals: protectedProcedure
    .input(z.object({ from: z.string(), to: z.string() }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db.query.expense.findMany({
        where: and(
          eq(expense.userId, ctx.session.user.id),
          eq(expense.status, "active"),
          gte(expense.date, new Date(input.from)),
          lte(expense.date, new Date(input.to)),
        ),
        columns: { date: true, amount: true },
        orderBy: expense.date,
      });

      const daily: Record<string, number> = {};
      for (const r of rows) {
        const key = r.date.toISOString().split("T")[0]!;
        daily[key] = (daily[key] ?? 0) + r.amount;
      }
      return daily;
    }),

  // ── Recurring expenses ────────────────────────────────────
  listRecurring: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.query.recurringExpense.findMany({
      where: and(
        eq(recurringExpense.userId, ctx.session.user.id),
        eq(recurringExpense.isActive, true),
      ),
      orderBy: recurringExpense.nextDue,
    });
  }),

  createRecurring: protectedProcedure
    .input(z.object({
      category:    z.enum(EXPENSE_CATS),
      amount:      z.number().positive(),
      description: z.string().min(1),
      paymentMode: z.enum(PAYMENT_MODES).default("cash"),
      frequency:   z.enum(["daily","weekly","monthly","yearly"]),
      startDate:   z.string(),
      endDate:     z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const start = new Date(input.startDate);
      const nextDue = new Date(start);

      const [rec] = await ctx.db.insert(recurringExpense).values({
        ...input,
        userId:    ctx.session.user.id,
        startDate: start,
        endDate:   input.endDate ? new Date(input.endDate) : undefined,
        nextDue,
      }).returning();
      return rec;
    }),

  deleteRecurring: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.update(recurringExpense)
        .set({ isActive: false })
        .where(and(eq(recurringExpense.id, input.id), eq(recurringExpense.userId, ctx.session.user.id)));
    }),
});

