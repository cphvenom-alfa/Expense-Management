
// ============================================================
// src/app/(app)/dashboard/page.tsx
// ============================================================
"use client";
import { useState } from "react";
import { api } from "@/trpc/react";
import Link from "next/link";
import {
  TrendingUp, TrendingDown, DollarSign, CreditCard,
  ArrowRight, Plus, AlertTriangle, Calendar,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar, Legend,
} from "recharts";

const EXPENSE_EMOJI: Record<string, string> = {
  salary:"👥", rent:"🏠", inventory:"📦", transport:"🚗",
  utilities:"💡", marketing:"📢", maintenance:"🔧", taxes:"📋",
  insurance:"🛡️", office:"🖥️", food:"🍽️", travel:"✈️", miscellaneous:"📎",
};
const INCOME_EMOJI: Record<string, string> = {
  sales:"💰", services:"🛠️", investment:"📈", loan:"🏦",
  grant:"🎁", refund:"↩️", other:"💼",
};

function fmtCurrency(n: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
}

function fmtDate(d: string | Date) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function DashboardPage() {
  const { data: me }    = api.profile.me.useQuery();
  const { data: kpis }  = api.analytics.kpis.useQuery();
  const { data: recent = [] } = api.analytics.recentTransactions.useQuery({ limit: 8 });

  const now   = new Date();
  const year  = now.getFullYear();
  const month = now.getMonth() + 1;

  const { data: trend = [] } = api.analytics.monthlyTrend.useQuery({ year });
  const { data: budgetUsage = [] } = api.budget.usage.useQuery({ year, month });

  const currency = me?.currency ?? "INR";
  const overBudget = budgetUsage.filter(b => b.pct >= 90);

  return (
    <div className="flex-1 overflow-y-auto">
      {/* Header */}
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">
          Good {now.getHours() < 12 ? "morning" : now.getHours() < 17 ? "afternoon" : "evening"},{" "}
          {me?.name?.split(" ")[0]} 👋
        </h1>
        <p className="text-sm text-gray-400 mt-0.5">
          {now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>

      <div className="px-8 py-6 space-y-6">

        {/* KPI cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              label: "Today's Income",
              value: fmtCurrency(kpis?.today.income ?? 0, currency),
              sub:   "Today",
              icon:  DollarSign,
              color: "bg-green-50 text-green-600",
              trend: null,
            },
            {
              label: "Today's Expense",
              value: fmtCurrency(kpis?.today.expense ?? 0, currency),
              sub:   "Today",
              icon:  CreditCard,
              color: "bg-red-50 text-red-600",
              trend: null,
            },
            {
              label: "Monthly Income",
              value: fmtCurrency(kpis?.thisMonth.income ?? 0, currency),
              sub:   "This month",
              icon:  TrendingUp,
              color: "bg-blue-50 text-blue-600",
              trend: null,
            },
            {
              label: "Net Profit",
              value: fmtCurrency(kpis?.thisMonth.profit ?? 0, currency),
              sub:   `${(kpis?.profitChange ?? 0) >= 0 ? "+" : ""}${(kpis?.profitChange ?? 0).toFixed(1)}% vs last month`,
              icon:  (kpis?.thisMonth.profit ?? 0) >= 0 ? TrendingUp : TrendingDown,
              color: (kpis?.thisMonth.profit ?? 0) >= 0 ? "bg-violet-50 text-violet-600" : "bg-red-50 text-red-600",
              trend: kpis?.profitChange,
            },
          ].map(card => (
            <div key={card.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-gray-400">{card.label}</p>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${card.color}`}>
                  <card.icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl font-black text-gray-900">{card.value}</p>
              <p className={`text-xs mt-0.5 ${
                card.trend !== null
                  ? (card.trend ?? 0) >= 0 ? "text-green-600" : "text-red-500"
                  : "text-gray-400"
              }`}>
                {card.sub}
              </p>
            </div>
          ))}
        </div>

        {/* Budget alerts */}
        {overBudget.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <p className="text-sm font-bold text-amber-800">Budget Alerts</p>
            </div>
            <div className="space-y-2">
              {overBudget.map(b => (
                <div key={b.id} className="flex items-center justify-between">
                  <p className="text-sm text-amber-700">
                    {b.category ? `${b.category} budget` : b.name}
                  </p>
                  <div className="flex items-center gap-2">
                    <div className="w-24 bg-amber-200 rounded-full h-1.5">
                      <div
                        className="h-1.5 rounded-full bg-amber-600"
                        style={{ width: `${Math.min(b.pct, 100)}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-amber-800">{b.pct.toFixed(0)}%</span>
                  </div>
                </div>
              ))}
            </div>
            <Link href="/budgets" className="text-xs text-amber-700 font-semibold hover:underline mt-2 block">
              Manage budgets →
            </Link>
          </div>
        )}

        {/* Monthly trend chart */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-bold text-gray-900">Monthly Overview — {year}</h2>
            <Link href="/reports" className="text-xs text-violet-600 font-semibold hover:underline flex items-center gap-1">
              Full report <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={trend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip
                formatter={(value) => fmtCurrency(Number(value ?? 0), currency)}
                contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="income"  name="Income"  fill="#7c3aed" radius={[4,4,0,0]} />
              <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[4,4,0,0]} />
              <Bar dataKey="profit"  name="Profit"  fill="#10b981" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Bottom row: recent transactions + quick actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

          {/* Recent transactions */}
          <div className="md:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-900">Recent Transactions</h2>
              <Link href="/expenses" className="text-xs text-violet-600 font-semibold hover:underline">View all</Link>
            </div>
            {recent.length === 0 ? (
              <div className="text-center py-8">
                <CreditCard className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400">No transactions yet</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recent.map(txn => (
                  <div key={txn.id} className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 ${
                      txn.type === "income" ? "bg-green-50" : "bg-red-50"
                    }`}>
                      {txn.type === "income"
                        ? (INCOME_EMOJI[(txn as any).category] ?? "💰")
                        : (EXPENSE_EMOJI[(txn as any).category] ?? "💸")}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate capitalize">
                        {(txn as any).description ?? (txn as any).category}
                      </p>
                      <p className="text-xs text-gray-400 capitalize">
                        {(txn as any).category} · {fmtDate(txn.date)}
                      </p>
                    </div>
                    <p className={`text-sm font-bold shrink-0 ${
                      txn.type === "income" ? "text-green-600" : "text-red-500"
                    }`}>
                      {txn.type === "income" ? "+" : "-"}{fmtCurrency(txn.amount, currency)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick actions */}
          <div className="space-y-3">
            <h2 className="font-bold text-gray-900">Quick Add</h2>
            {[
              { href: "/expenses?new=1",  label: "Add Expense", icon: CreditCard,  color: "bg-red-600 hover:bg-red-500"    },
              { href: "/income?new=1",    label: "Add Income",  icon: DollarSign,  color: "bg-green-600 hover:bg-green-500" },
              { href: "/reports",         label: "View Report", icon: BarChart,   color: "bg-violet-600 hover:bg-violet-500" },
            ].map(a => (
              <Link key={a.href} href={a.href}>
                <div className={`flex items-center gap-3 rounded-2xl p-4 text-white font-bold text-sm cursor-pointer transition ${a.color} mb-3`}>
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <a.icon className="w-5 h-5" />
                  </div>
                  {a.label}
                  <ArrowRight className="w-4 h-4 ml-auto" />
                </div>
              </Link>
            ))}

            {/* Month summary */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <p className="text-xs font-bold text-gray-500 mb-3 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> This Month
              </p>
              {[
                { label: "Income",  value: kpis?.thisMonth.income  ?? 0, color: "text-green-600" },
                { label: "Expense", value: kpis?.thisMonth.expense ?? 0, color: "text-red-500"   },
                { label: "Profit",  value: kpis?.thisMonth.profit  ?? 0, color: (kpis?.thisMonth.profit ?? 0) >= 0 ? "text-violet-600" : "text-red-600" },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between py-1.5 border-b border-gray-50 last:border-0">
                  <p className="text-xs text-gray-500">{s.label}</p>
                  <p className={`text-sm font-black ${s.color}`}>{fmtCurrency(s.value, currency)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

