// ============================================================
/** biome-ignore-all assist/source/useSortedAttributes: <explanation> */
/** biome-ignore-all lint/a11y/useButtonType: <explanation> */
/** biome-ignore-all lint/nursery/useSortedClasses: <explanation> */
// src/app/(app)/reports/page.tsx
// ============================================================
"use client";
import { useState } from "react";
import { api } from "@/trpc/react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend,
} from "recharts";
import { BarChart3, TrendingUp, TrendingDown, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

const COLORS = [
  "#7c3aed","#2563eb","#0891b2","#059669","#ca8a04",
  "#dc2626","#db2777","#ea580c","#65a30d","#0d9488",
  "#4f46e5","#9333ea","#c2410c",
];

const EXP_CAT_EMOJI: Record<string, string> = {
  salary:"👥", rent:"🏠", inventory:"📦", transport:"🚗",
  utilities:"💡", marketing:"📢", maintenance:"🔧", taxes:"📋",
  insurance:"🛡️", office:"🖥️", food:"🍽️", travel:"✈️", miscellaneous:"📎",
};

const INC_CAT_EMOJI: Record<string, string> = {
  sales:"💰", services:"🛠️", investment:"📈", loan:"🏦",
  grant:"🎁", refund:"↩️", other:"💼",
};

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0,
  }).format(n);
}

const PERIOD_PRESETS = [
  { label: "This Week",  days: 7  },
  { label: "This Month", days: 30 },
  { label: "3 Months",   days: 90 },
  { label: "6 Months",   days: 180},
  { label: "This Year",  days: 365},
];

export default function ReportsPage() {
  const now   = new Date();
  const year  = now.getFullYear();

  const [from, setFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30);
    return d.toISOString().split("T")[0]!;
  });
  const [to, setTo] = useState(now.toISOString().split("T")[0]!);

  const { data: pl }    = api.analytics.profitLoss.useQuery({ from, to });
  const { data: trend = [] } = api.analytics.monthlyTrend.useQuery({ year });

  function applyPreset(days: number) {
    const end   = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);
    setFrom(start.toISOString().split("T")[0]!);
    setTo(end.toISOString().split("T")[0]!);
  }

  // Build pie data for expenses
  const expPieData = Object.entries(pl?.expByCategory ?? {})
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const incPieData = Object.entries(pl?.incByCategory ?? {})
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const isProfit = (pl?.netProfit ?? 0) >= 0;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-violet-600" /> Reports & Analytics
          </h1>
          <p className="text-sm text-gray-400 mt-0.5">Visualize your financial performance</p>
        </div>
        <Button variant="outline" className="rounded-xl h-9 text-xs">
          <Download className="w-3.5 h-3.5 mr-1.5" /> Export PDF
        </Button>
      </div>

      <div className="px-8 py-6 space-y-6">

        {/* Date range picker */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
          <div className="flex gap-2 flex-wrap">
            {PERIOD_PRESETS.map(p => (
              <button key={p.label} onClick={() => applyPreset(p.days)}
                className="rounded-full px-3 py-1.5 text-xs font-semibold bg-gray-100 text-gray-600 hover:bg-violet-100 hover:text-violet-700 transition">
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <input type="date" value={from} onChange={e => setFrom(e.target.value)}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none transition" />
            <span className="text-gray-400 text-sm">to</span>
            <input type="date" value={to} onChange={e => setTo(e.target.value)}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none transition" />
          </div>
        </div>

        {/* P&L summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Income",   value: pl?.totalIncome  ?? 0, color: "text-green-600", bg: "bg-green-50"   },
            { label: "Total Expense",  value: pl?.totalExpense ?? 0, color: "text-red-500",   bg: "bg-red-50"     },
            { label: "Net Profit",     value: pl?.netProfit    ?? 0, color: isProfit ? "text-violet-600" : "text-red-600", bg: isProfit ? "bg-violet-50" : "bg-red-50" },
            { label: "Profit Margin",  value: null, color: isProfit ? "text-teal-600" : "text-red-600", bg: "bg-teal-50", pct: pl?.profitMargin ?? 0 },
          ].map(card => (
            <div key={card.label} className={`rounded-2xl border border-gray-100 shadow-sm p-4 ${card.bg}`}>
              <p className="text-xs font-semibold text-gray-500 mb-1">{card.label}</p>
              <p className={`text-2xl font-black ${card.color}`}>
                {card.value !== null ? fmtCurrency(card.value) : `${(card.pct ?? 0).toFixed(1)}%`}
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                {from} — {to}
              </p>
            </div>
          ))}
        </div>

        {/* Daily income vs expense chart */}
        {(pl?.dailyChart ?? []).length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-bold text-gray-900 mb-5">Daily Income vs Expense</h2>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={pl!.dailyChart} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#059669" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0}    />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#dc2626" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0}    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date"
                  tickFormatter={(v: string | number | Date) => new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
                <Tooltip
                  labelFormatter={(label) => {
                    if (!label) return '';
                    const date = new Date(label as string | number | Date);
                    return date.toLocaleDateString("en-IN", { day: "numeric", month: "long" });
                  }}
                  formatter={(value) => {
                    if (typeof value === 'number') return fmtCurrency(value);
                    const num = Number(value);
                    return fmtCurrency(isNaN(num) ? 0 : num);
                  }}
                  contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="income"  name="Income"  stroke="#059669" fill="url(#incGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="expense" name="Expense" stroke="#dc2626" fill="url(#expGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Monthly trend for the year */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-bold text-gray-900 mb-5">Monthly Trend — {year}</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={trend} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
              <Tooltip
                formatter={(value) => fmtCurrency(typeof value === 'number' ? value : 0)}
                contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="income"  name="Income"  fill="#059669" radius={[4,4,0,0]} />
              <Bar dataKey="expense" name="Expense" fill="#dc2626" radius={[4,4,0,0]} />
              <Bar dataKey="profit"  name="Profit"  fill="#7c3aed" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie charts row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          {/* Expense by category */}
          {expPieData.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h2 className="font-bold text-gray-900 mb-4">Expense by Category</h2>
              <div className="flex items-center gap-4">
                <ResponsiveContainer width={180} height={180}>
                  <PieChart>
                    <Pie data={expPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                      dataKey="value" paddingAngle={2}>
                      {expPieData.map((_, i) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: <explanation>
<Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => fmtCurrency(typeof value === 'number' ? value : Number(value) || 0)}
                      contentStyle={{ borderRadius: 12, fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-1.5">
                  {expPieData.slice(0, 6).map((d, i) => (
                    <div key={d.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs text-gray-600 capitalize">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                        {EXP_CAT_EMOJI[d.name] ?? "📎"} {d.name}
                      </span>
                      <span className="text-xs font-bold text-red-600">{fmtCurrency(d.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Income by category */}
          {incPieData.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h2 className="font-bold text-gray-900 mb-4">Income by Source</h2>
              <div className="flex items-center gap-4">
                <ResponsiveContainer width={180} height={180}>
                  <PieChart>
                    <Pie data={incPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                      dataKey="value" paddingAngle={2}>
                      {incPieData.map((_, i) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: <explanation>
<Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => fmtCurrency(Number(value ?? 0))}
                      contentStyle={{ borderRadius: 12, fontSize: 12 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-1.5">
                  {incPieData.slice(0, 6).map((d, i) => (
                    <div key={d.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs text-gray-600 capitalize">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                        {INC_CAT_EMOJI[d.name] ?? "💼"} {d.name}
                      </span>
                      <span className="text-xs font-bold text-green-600">{fmtCurrency(d.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Detailed breakdown table */}
        {expPieData.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-bold text-gray-900 mb-4">Expense Breakdown</h2>
            <div className="space-y-2.5">
              {expPieData.map((d, i) => {
                const pct = (pl?.totalExpense ?? 0) > 0
                  ? (d.value / pl!.totalExpense) * 100 : 0;
                return (
                  <div key={d.name}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-semibold text-gray-700 flex items-center gap-1.5 capitalize">
                        {EXP_CAT_EMOJI[d.name] ?? "📎"} {d.name}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-gray-400">{pct.toFixed(1)}%</span>
                        <span className="text-sm font-bold text-red-600 w-24 text-right">{fmtCurrency(d.value)}</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full transition-all"
                        style={{ width: `${pct}%`, background: COLORS[i % COLORS.length] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}


