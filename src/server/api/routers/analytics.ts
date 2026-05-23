
// ============================================================
// src/server/api/routers/analytics.ts
// ============================================================
import { expense as expTable, income as incTable } from "@/server/db/schema";
import { gte, lte } from "drizzle-orm";
import { and, desc, eq } from "drizzle-orm";
import z from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const analyticsRouter = createTRPCRouter({

  // Full profit/loss summary for any date range
  profitLoss: protectedProcedure
    .input(z.object({ from: z.string(), to: z.string() }))
    .query(async ({ ctx, input }) => {
      const from = new Date(input.from);
      const to   = new Date(input.to);

      const expenses = await ctx.db.query.expense.findMany({
        where: and(
          eq(expTable.userId, ctx.session.user.id),
          eq(expTable.status, "active"),
          gte(expTable.date,  from),
          lte(expTable.date,  to),
        ),
        columns: { category: true, amount: true, date: true, paymentMode: true },
      });

      const incomes = await ctx.db.query.income.findMany({
        where: and(
          eq(incTable.userId, ctx.session.user.id),
          eq(incTable.status, "active"),
          gte(incTable.date,  from),
          lte(incTable.date,  to),
        ),
        columns: { category: true, amount: true, date: true },
      });

      const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);
      const totalIncome  = incomes.reduce((s, i) => s + i.amount,  0);
      const netProfit    = totalIncome - totalExpense;

      const expByCategory: Record<string, number> = {};
      for (const e of expenses) {
        expByCategory[e.category] = (expByCategory[e.category] ?? 0) + e.amount;
      }

      const incByCategory: Record<string, number> = {};
      for (const i of incomes) {
        incByCategory[i.category] = (incByCategory[i.category] ?? 0) + i.amount;
      }

      // Daily net for chart
      const dailyMap: Record<string, { income: number; expense: number }> = {};
      for (const e of expenses) {
        const k = e.date.toISOString().split("T")[0]!;
        dailyMap[k] ??= { income: 0, expense: 0 };
        dailyMap[k]!.expense += e.amount;
      }
      for (const i of incomes) {
        const k = i.date.toISOString().split("T")[0]!;
        dailyMap[k] ??= { income: 0, expense: 0 };
        dailyMap[k]!.income += i.amount;
      }

      return {
        totalExpense, totalIncome, netProfit,
        profitMargin: totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0,
        expByCategory, incByCategory,
        dailyChart: Object.entries(dailyMap)
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([date, v]) => ({ date, ...v, net: v.income - v.expense })),
      };
    }),

  // Monthly totals for the year (trend view)
  monthlyTrend: protectedProcedure
    .input(z.object({ year: z.number() }))
    .query(async ({ ctx, input }) => {
      const from = new Date(input.year, 0, 1);
      const to   = new Date(input.year, 11, 31, 23, 59, 59);

      const expenses = await ctx.db.query.expense.findMany({
        where: and(
          eq(expTable.userId, ctx.session.user.id),
          eq(expTable.status, "active"),
          gte(expTable.date,  from),
          lte(expTable.date,  to),
        ),
        columns: { amount: true, date: true },
      });

      const incomes = await ctx.db.query.income.findMany({
        where: and(
          eq(incTable.userId, ctx.session.user.id),
          eq(incTable.status, "active"),
          gte(incTable.date,  from),
          lte(incTable.date,  to),
        ),
        columns: { amount: true, date: true },
      });

      const months: Array<{ month: number; label: string; income: number; expense: number; profit: number }> =
        Array.from({ length: 12 }, (_, i) => ({
          month: i + 1,
          label: new Date(input.year, i, 1).toLocaleString("default", { month: "short" }),
          income: 0, expense: 0, profit: 0,
        }));

      for (const e of expenses) {
        const m = e.date.getMonth();
        months[m]!.expense += e.amount;
      }
      for (const i of incomes) {
        const m = i.date.getMonth();
        months[m]!.income += i.amount;
      }
      for (const m of months) m.profit = m.income - m.expense;

      return months;
    }),

  // Dashboard KPIs — today, this week, this month
  kpis: protectedProcedure.query(async ({ ctx }) => {
    const now   = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endToday = new Date(today.getTime() + 86400000 - 1);

    // Month range
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd   = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    // Last month
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd   = new Date(now.getFullYear(), now.getMonth(),     0, 23, 59, 59);

    const getExp = async (from: Date, to: Date) => {
      const rows = await ctx.db.query.expense.findMany({
        where: and(
          eq(expTable.userId, ctx.session.user.id),
          eq(expTable.status, "active"),
          gte(expTable.date, from),
          lte(expTable.date, to),
        ),
        columns: { amount: true },
      });
      return rows.reduce((s, r) => s + r.amount, 0);
    };

    const getInc = async (from: Date, to: Date) => {
      const rows = await ctx.db.query.income.findMany({
        where: and(
          eq(incTable.userId, ctx.session.user.id),
          eq(incTable.status, "active"),
          gte(incTable.date, from),
          lte(incTable.date, to),
        ),
        columns: { amount: true },
      });
      return rows.reduce((s, r) => s + r.amount, 0);
    };

    const [
      todayExp, todayInc,
      monthExp, monthInc,
      lastMonthExp, lastMonthInc,
    ] = await Promise.all([
      getExp(today, endToday), getInc(today, endToday),
      getExp(monthStart, monthEnd), getInc(monthStart, monthEnd),
      getExp(lastMonthStart, lastMonthEnd), getInc(lastMonthStart, lastMonthEnd),
    ]);

    const monthProfit     = monthInc - monthExp;
    const lastMonthProfit = lastMonthInc - lastMonthExp;
    const profitChange    = lastMonthProfit !== 0
      ? ((monthProfit - lastMonthProfit) / Math.abs(lastMonthProfit)) * 100
      : 0;

    return {
      today:      { expense: todayExp, income: todayInc, profit: todayInc - todayExp },
      thisMonth:  { expense: monthExp, income: monthInc, profit: monthProfit },
      lastMonth:  { expense: lastMonthExp, income: lastMonthInc, profit: lastMonthProfit },
      profitChange,
    };
  }),

  // Recent transactions (mixed expenses + incomes)
  recentTransactions: protectedProcedure
    .input(z.object({ limit: z.number().default(10) }).optional())
    .query(async ({ ctx, input }) => {
      const lim = input?.limit ?? 10;
      const [expenses, incomes] = await Promise.all([
        ctx.db.query.expense.findMany({
          where: and(eq(expTable.userId, ctx.session.user.id), eq(expTable.status, "active")),
          orderBy: desc(expTable.date),
          limit: lim,
        }),
        ctx.db.query.income.findMany({
          where: and(eq(incTable.userId, ctx.session.user.id), eq(incTable.status, "active")),
          orderBy: desc(incTable.date),
          limit: lim,
        }),
      ]);

      return [
        ...expenses.map(e => ({ ...e, type: "expense" as const })),
        ...incomes.map(i => ({ ...i, type: "income" as const })),
      ]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, lim);
    }),
});


