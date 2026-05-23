
// ============================================================
/** biome-ignore-all lint/a11y/noLabelWithoutControl: <explanation> */
/** biome-ignore-all lint/a11y/useButtonType: <explanation> */
/** biome-ignore-all lint/nursery/useSortedClasses: <explanation> */
// src/app/(app)/income/page.tsx
// ============================================================
"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import { Plus, Search, Trash2, Pencil, X, DollarSign } from "lucide-react";

const INC_CATS = ["sales","services","investment","loan","grant","refund","other"] as const;
const PAY_MODES = ["cash","upi","card","bank_transfer","cheque","other"] as const;
const CAT_EMOJI: Record<string, string> = {
  sales:"💰", services:"🛠️", investment:"📈", loan:"🏦",
  grant:"🎁", refund:"↩️", other:"💼",
};
const PM_LABEL: Record<string, string> = {
  cash:"Cash", upi:"UPI", card:"Card",
  bank_transfer:"Bank Transfer", cheque:"Cheque", other:"Other",
};

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}

const today      = new Date().toISOString().split("T")[0]!;
const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0]!;

const EMPTY = {
  date: today, category: "sales" as typeof INC_CATS[number],
  amount: "", description: "", source: "",
  paymentMode: "cash" as typeof PAY_MODES[number],
  tags: "", notes: "",
};

export default function IncomePage() {
  const utils  = api.useUtils();
  const params = useSearchParams();

  const [showForm,   setShowForm]   = useState(params.get("new") === "1");
  const [editId,     setEditId]     = useState<string | null>(null);
  const [form,       setForm]       = useState(EMPTY);
  const [filterFrom, setFilterFrom] = useState(monthStart);
  const [filterTo,   setFilterTo]   = useState(today);
  const [filterCat,  setFilterCat]  = useState("");
  const [search,     setSearch]     = useState("");

  const { data: incomes = [], isLoading } = api.income.list.useQuery({
    from: filterFrom, to: filterTo,
    category: filterCat ? (filterCat as any) : undefined,
    limit: 100,
  });
  const { data: summary } = api.income.summary.useQuery({ from: filterFrom, to: filterTo });

  const create = api.income.create.useMutation({ onSuccess: () => { void utils.income.list.invalidate(); void utils.analytics.kpis.invalidate(); resetForm(); } });
  const update = api.income.update.useMutation({ onSuccess: () => { void utils.income.list.invalidate(); resetForm(); } });
  const del    = api.income.delete.useMutation({ onSuccess: () => { void utils.income.list.invalidate(); void utils.analytics.kpis.invalidate(); } });

  function resetForm() { setForm(EMPTY); setEditId(null); setShowForm(false); }

  function startEdit(inc: any) {
    setForm({
      date:        new Date(inc.date).toISOString().split("T")[0]!,
      category:    inc.category,
      amount:      inc.amount.toString(),
      description: inc.description ?? "",
      source:      inc.source      ?? "",
      paymentMode: inc.paymentMode,
      tags:        (inc.tags ?? []).join(", "),
      notes:       inc.notes ?? "",
    });
    setEditId(inc.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSubmit() {
    const payload = {
      date:        form.date,
      category:    form.category,
      amount:      parseFloat(form.amount),
      description: form.description || undefined,
      source:      form.source      || undefined,
      paymentMode: form.paymentMode,
      tags:        form.tags ? form.tags.split(",").map(t => t.trim()).filter(Boolean) : [],
      notes:       form.notes || undefined,
    };
    if (editId) update.mutate({ id: editId, ...payload });
    else        create.mutate(payload);
  }

  const filtered = incomes.filter(i =>
    !search ||
    (i.description ?? "").toLowerCase().includes(search.toLowerCase()) ||
    i.category.toLowerCase().includes(search.toLowerCase()) ||
    (i.source ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const inputCls = "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-green-500 focus:bg-white focus:outline-none transition";

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Income</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Total: <strong className="text-green-600">{fmtCurrency(summary?.total ?? 0)}</strong>
            {" · "}{summary?.count ?? 0} entries
          </p>
        </div>
        <Button onClick={() => { setShowForm(v => !v); setEditId(null); setForm(EMPTY); }}
          className="rounded-xl bg-green-600 hover:bg-green-500 text-white font-bold h-9 px-4 text-sm">
          <Plus className="w-4 h-4 mr-1.5" /> Add Income
        </Button>
      </div>

      <div className="px-8 py-6 space-y-5">

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-2xl border border-green-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-gray-900">{editId ? "Edit Income" : "New Income Entry"}</h2>
              <button onClick={resetForm} className="text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Date *</label>
                <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Category *</label>
                <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value as any }))} className={inputCls}>
                  {INC_CATS.map(c => <option key={c} value={c}>{CAT_EMOJI[c]} {c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Amount (₹) *</label>
                <input type="number" min="0" step="0.01" value={form.amount}
                  onChange={e => setForm(p => ({ ...p, amount: e.target.value }))}
                  placeholder="0.00" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Payment Mode</label>
                <select value={form.paymentMode} onChange={e => setForm(p => ({ ...p, paymentMode: e.target.value as any }))} className={inputCls}>
                  {PAY_MODES.map(m => <option key={m} value={m}>{PM_LABEL[m]}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Source / Client</label>
                <input value={form.source} onChange={e => setForm(p => ({ ...p, source: e.target.value }))}
                  placeholder="e.g. Client name, platform" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Tags</label>
                <input value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))}
                  placeholder="e.g. q1, recurring" className={inputCls} />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
                <input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="What was this income from?" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Notes</label>
                <input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  placeholder="Optional notes" className={inputCls} />
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={resetForm} className="flex-1 rounded-xl h-10">Cancel</Button>
              <Button onClick={handleSubmit}
                disabled={!form.amount || !form.date || create.isPending || update.isPending}
                className="flex-1 rounded-xl h-10 bg-green-600 hover:bg-green-500 text-white font-bold">
                {create.isPending || update.isPending ? "Saving..." : editId ? "Update" : "Save Income"}
              </Button>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-40">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search income..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-4 py-2.5 text-sm focus:border-green-500 focus:outline-none transition" />
            </div>
            <input type="date" value={filterFrom} onChange={e => setFilterFrom(e.target.value)}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:outline-none transition" />
            <input type="date" value={filterTo} onChange={e => setFilterTo(e.target.value)}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:outline-none transition" />
            <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:outline-none transition">
              <option value="">All Categories</option>
              {INC_CATS.map(c => <option key={c} value={c}>{CAT_EMOJI[c]} {c}</option>)}
            </select>
          </div>
        </div>

        {/* Category summary */}
        {summary && Object.keys(summary.byCategory).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {Object.entries(summary.byCategory).sort((a,b) => b[1]-a[1]).map(([cat, amt]) => (
              <span key={cat} className="flex items-center gap-1.5 bg-white border border-gray-100 rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm">
                {CAT_EMOJI[cat] ?? "💼"} <span className="capitalize">{cat}</span>
                <span className="text-green-600 font-black">{fmtCurrency(amt)}</span>
              </span>
            ))}
          </div>
        )}

        {/* Income list */}
        {isLoading ? (
          <div className="flex justify-center py-16">
            <div className="h-7 w-7 animate-spin rounded-full border-4 border-green-600 border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <DollarSign className="w-10 h-10 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400 font-medium">No income entries found</p>
            <Button onClick={() => setShowForm(true)} className="mt-4 rounded-xl bg-green-600 text-white text-sm font-bold h-9 px-5">
              <Plus className="w-4 h-4 mr-1.5" /> Add Income
            </Button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="grid grid-cols-12 gap-2 px-5 py-3 bg-gray-50 text-xs font-bold text-gray-500 uppercase">
              <span className="col-span-1">Date</span>
              <span className="col-span-2">Category</span>
              <span className="col-span-3">Description</span>
              <span className="col-span-2">Source</span>
              <span className="col-span-1">Mode</span>
              <span className="col-span-2 text-right">Amount</span>
              <span className="col-span-1 text-right">Actions</span>
            </div>
            {filtered.map((inc, i) => (
              <div key={inc.id}
                className={`grid grid-cols-12 gap-2 px-5 py-3.5 items-center ${i > 0 ? "border-t border-gray-100" : ""}`}>
                <span className="col-span-1 text-xs text-gray-400">
                  {new Date(inc.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </span>
                <span className="col-span-2 text-sm font-semibold text-gray-700 flex items-center gap-1.5 capitalize">
                  {CAT_EMOJI[inc.category] ?? "💼"} {inc.category}
                </span>
                <span className="col-span-3 text-sm text-gray-600 truncate">{inc.description ?? "—"}</span>
                <span className="col-span-2 text-xs text-gray-400 truncate">{(inc as any).source ?? "—"}</span>
                <span className="col-span-1 text-xs text-gray-400 capitalize">{PM_LABEL[inc.paymentMode]}</span>
                <span className="col-span-2 text-sm font-bold text-green-600 text-right">{fmtCurrency(inc.amount)}</span>
                <div className="col-span-1 flex justify-end gap-1">
                  <button onClick={() => startEdit(inc)} className="text-gray-400 hover:text-green-600 transition p-1">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => del.mutate({ id: inc.id })} className="text-gray-400 hover:text-red-500 transition p-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


