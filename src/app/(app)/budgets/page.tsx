// ============================================================
/** biome-ignore-all lint/suspicious/noArrayIndexKey: <explanation> */
/** biome-ignore-all lint/a11y/noLabelWithoutControl: <explanation> */
/** biome-ignore-all lint/a11y/useButtonType: <explanation> */
// src/app/(app)/budgets/page.tsx
// ============================================================
"use client";
import { useState } from "react";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import { PiggyBank, Plus, Trash2, AlertTriangle, CheckCircle, X } from "lucide-react";

const CATEGORIES = [
  "salary","rent","inventory","transport","utilities",
  "marketing","maintenance","taxes","insurance","office",
  "food","travel","miscellaneous",
] as const;

const CAT_EMOJI: Record<string, string> = {
  salary:"👥", rent:"🏠", inventory:"📦", transport:"🚗",
  utilities:"💡", marketing:"📢", maintenance:"🔧", taxes:"📋",
  insurance:"🛡️", office:"🖥️", food:"🍽️", travel:"✈️", miscellaneous:"📎",
};

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0,
  }).format(n);
}

export default function BudgetsPage() {
  const utils = api.useUtils();
  const now   = new Date();
  const [year,  setYear]  = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "", category: "" as string, period: "monthly" as "monthly"|"yearly",
    amount: "", year: now.getFullYear(), month: now.getMonth() + 1,
  });

  const { data: usage = [],   isLoading } = api.budget.usage.useQuery({ year, month });
  const { data: allBudgets = [] }         = api.budget.list.useQuery({ year });

  const create = api.budget.create.useMutation({
    onSuccess: () => {
      void utils.budget.usage.invalidate();
      void utils.budget.list.invalidate();
      setShowForm(false);
      setForm({ name: "", category: "", period: "monthly", amount: "", year: now.getFullYear(), month: now.getMonth() + 1 });
    },
  });
  const del = api.budget.delete.useMutation({
    onSuccess: () => {
      void utils.budget.usage.invalidate();
      void utils.budget.list.invalidate();
    },
  });

  const months = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December",
  ];

  const overBudget   = usage.filter(b => b.pct >= 100);
  const nearBudget   = usage.filter(b => b.pct >= 80 && b.pct < 100);
  const withinBudget = usage.filter(b => b.pct < 80);

  const inputCls = "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-violet-500 focus:bg-white focus:outline-none transition";

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <PiggyBank className="w-6 h-6 text-violet-600" /> Budgets
          </h1>
          <p className="text-sm text-gray-400 mt-0.5">Set limits and track spending</p>
        </div>
        <Button onClick={() => setShowForm(v => !v)}
          className="rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold h-9 px-4 text-sm">
          <Plus className="w-4 h-4 mr-1.5" /> New Budget
        </Button>
      </div>

      <div className="px-8 py-6 space-y-5">

        {/* Create form */}
        {showForm && (
          <div className="bg-white rounded-2xl border border-violet-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-gray-900">New Budget</h2>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Budget Name *</label>
                <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Monthly Rent" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Category (optional)</label>
                <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} className={inputCls}>
                  <option value="">Overall (all expenses)</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{CAT_EMOJI[c]} {c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Budget Amount (₹) *</label>
                <input type="number" min="0" value={form.amount}
                  onChange={e => setForm(p => ({ ...p, amount: e.target.value }))}
                  placeholder="0" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Period</label>
                <select value={form.period} onChange={e => setForm(p => ({ ...p, period: e.target.value as any }))} className={inputCls}>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Year</label>
                <input type="number" value={form.year}
                  onChange={e => setForm(p => ({ ...p, year: parseInt(e.target.value) }))} className={inputCls} />
              </div>
              {form.period === "monthly" && (
                <div>
                  {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-600 mb-1">Month</label>
                  <select value={form.month} onChange={e => setForm(p => ({ ...p, month: parseInt(e.target.value) }))} className={inputCls}>
                    {months.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowForm(false)} className="flex-1 rounded-xl h-10">Cancel</Button>
              <Button onClick={() => create.mutate({
                name:     form.name,
                category: form.category ? (form.category as any) : undefined,
                period:   form.period,
                amount:   parseFloat(form.amount),
                year:     form.year,
                month:    form.period === "monthly" ? form.month : undefined,
              })} disabled={!form.name || !form.amount || create.isPending}
                className="flex-1 rounded-xl h-10 bg-violet-600 hover:bg-violet-500 text-white font-bold">
                {create.isPending ? "Creating..." : "Create Budget"}
              </Button>
            </div>
          </div>
        )}

        {/* Month / Year selector */}
        <div className="flex items-center gap-3 bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <select value={month} onChange={e => setMonth(parseInt(e.target.value))}
            className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none transition">
            {months.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
          </select>
          <input type="number" value={year} onChange={e => setYear(parseInt(e.target.value))}
            className="w-24 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none transition" />
          <p className="text-sm text-gray-400 ml-auto">{usage.length} budgets · {overBudget.length} over limit</p>
        </div>

        {/* Over budget alerts */}
        {overBudget.length > 0 && (
          <div className="space-y-2">
            {overBudget.map(b => (
              <div key={b.id} className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-2xl px-5 py-4">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-red-800">
                    {b.category ? `${CAT_EMOJI[b.category] ?? ""} ${b.category}` : b.name} — OVER BUDGET
                  </p>
                  <p className="text-xs text-red-600">
                    Spent {fmtCurrency(b.spent)} of {fmtCurrency(b.amount)} ({b.pct.toFixed(0)}%)
                    · Over by {fmtCurrency(Math.abs(b.remaining))}
                  </p>
                </div>
                <button onClick={() => del.mutate({ id: b.id })}
                  className="text-red-400 hover:text-red-600 transition p-1 shrink-0">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Near limit warnings */}
        {nearBudget.length > 0 && (
          <div className="space-y-2">
            {nearBudget.map(b => (
              <div key={b.id} className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-amber-800">
                    {b.category ? `${CAT_EMOJI[b.category] ?? ""} ${b.category}` : b.name} — Approaching limit
                  </p>
                  <p className="text-xs text-amber-700">
                    Spent {fmtCurrency(b.spent)} of {fmtCurrency(b.amount)} · {fmtCurrency(b.remaining)} remaining
                  </p>
                </div>
                <button onClick={() => del.mutate({ id: b.id })}
                  className="text-amber-400 hover:text-red-500 transition p-1 shrink-0">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* All budget usage */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="h-7 w-7 animate-spin rounded-full border-4 border-violet-600 border-t-transparent" />
          </div>
        ) : usage.length === 0 ? (
          <div className="text-center py-20">
            <PiggyBank className="w-10 h-10 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400 font-medium">No budgets set for this period</p>
            <Button onClick={() => setShowForm(true)} className="mt-4 rounded-xl bg-violet-600 text-white text-sm font-bold h-9 px-5">
              <Plus className="w-4 h-4 mr-1.5" /> Create Budget
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {withinBudget.map(b => (
              <div key={b.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                    <p className="font-semibold text-gray-900 text-sm">
                      {b.category ? `${CAT_EMOJI[b.category] ?? ""} ${b.category}` : b.name}
                    </p>
                    <span className="text-[10px] font-bold bg-gray-100 text-gray-500 rounded-full px-2 py-0.5 capitalize">
                      {b.period}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-black text-violet-600">
                      {fmtCurrency(b.spent)} / {fmtCurrency(b.amount)}
                    </span>
                    <button onClick={() => del.mutate({ id: b.id })}
                      // biome-ignore lint/nursery/useSortedClasses: <explanation>
                      className="text-gray-400 hover:text-red-500 transition p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div className="h-2.5 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all"
                    style={{ width: `${b.pct}%` }} />
                </div>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-xs text-gray-400">{b.pct.toFixed(0)}% used</span>
                  <span className="text-xs text-green-600 font-semibold">{fmtCurrency(b.remaining)} remaining</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

