// ============================================================
// src/server/api/root.ts
// ============================================================
import { createTRPCRouter, createCallerFactory } from "@/server/api/trpc";
import { expenseRouter }   from "@/server/api/routers/expense";
import { incomeRouter }    from "@/server/api/routers/income";
import { budgetRouter }    from "@/server/api/routers/budget";
import { profileRouter }   from "@/server/api/routers/profile";
import { analyticsRouter } from "@/server/api/routers/analytics";

export const appRouter = createTRPCRouter({
  expense:   expenseRouter,
  income:    incomeRouter,
  budget:    budgetRouter,
  profile:   profileRouter,
  analytics: analyticsRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);