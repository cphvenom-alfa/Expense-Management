// ============================================================
/** biome-ignore-all lint/a11y/noLabelWithoutControl: <explanation> */
/** biome-ignore-all lint/a11y/useButtonType: <explanation> */
/** biome-ignore-all lint/nursery/useSortedClasses: <explanation> */
// src/app/(app)/expenses/page.tsx
// ============================================================
"use client";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import {
  Plus, Search, Filter, Trash2, Pencil, X,
  RefreshCw, CreditCard, ChevronDown,
} from "lucide-react";
import { useUploadThing } from "@/utils/uploadthing";

const CATEGORIES = [
  "salary","rent","inventory","transport","utilities",
  "marketing","maintenance","taxes","insurance","office",
  "food","travel","miscellaneous",
] as const;

const PAYMENT_MODES = ["cash","upi","card","bank_transfer","cheque","other"] as const;

const CAT_EMOJI: Record<string, string> = {
  salary:"👥", rent:"🏠", inventory:"📦", transport:"🚗",
  utilities:"💡", marketing:"📢", maintenance:"🔧", taxes:"📋",
  insurance:"🛡️", office:"🖥️", food:"🍽️", travel:"✈️", miscellaneous:"📎",
};

const PM_LABEL: Record<string, string> = {
  cash:"Cash", upi:"UPI", card:"Card",
  bank_transfer:"Bank Transfer", cheque:"Cheque", other:"Other",
};

function fmtCurrency(n: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}

const today = new Date().toISOString().split("T")[0]!;
const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0]!;

const EMPTY_FORM = {
  date: today, category: "miscellaneous" as typeof CATEGORIES[number],
  amount: "", description: "", paymentMode: "cash" as typeof PAYMENT_MODES[number],
  vendor: "", tags: "", notes: "", receiptUrl: "",
};

export default function ExpensesPage() {
  const utils  = api.useUtils();
  const params = useSearchParams();

  const [showForm,   setShowForm]   = useState(params.get("new") === "1");
  const [editId,     setEditId]     = useState<string | null>(null);
  const [form,       setForm]       = useState(EMPTY_FORM);
  const [filterFrom, setFilterFrom] = useState(monthStart);
  const [filterTo,   setFilterTo]   = useState(today);
  const [filterCat,  setFilterCat]  = useState<string>("");
  const [filterMode, setFilterMode] = useState<string>("");
  const [search,     setSearch]     = useState("");
  const [uploading,  setUploading]  = useState(false);
  const [showRecurring, setShowRecurring] = useState(false);

  const { data: expenses = [], isLoading } = api.expense.list.useQuery({
    from: filterFrom, to: filterTo,
    category:    filterCat  ? (filterCat  as any) : undefined,
    paymentMode: filterMode ? (filterMode as any) : undefined,
    limit: 100,
  });

  const { data: summary } = api.expense.summary.useQuery({ from: filterFrom, to: filterTo });
  const { data: recurring = [] } = api.expense.listRecurring.useQuery();

  const create        = api.expense.create.useMutation({ onSuccess: () => { void utils.expense.list.invalidate(); void utils.analytics.kpis.invalidate(); resetForm(); } });
  const update        = api.expense.update.useMutation({ onSuccess: () => { void utils.expense.list.invalidate(); resetForm(); } });
  const del           = api.expense.delete.useMutation({ onSuccess: () => { void utils.expense.list.invalidate(); void utils.analytics.kpis.invalidate(); } });
  const delRecurring  = api.expense.deleteRecurring.useMutation({ onSuccess: () => void utils.expense.listRecurring.invalidate() });

  const { startUpload } = useUploadThing("receiptUpload", {
    onClientUploadComplete: (res: { url: any; }[]) => { setForm(p => ({ ...p, receiptUrl: res[0]?.url ?? "" })); setUploading(false); },
    onUploadError: () => setUploading(false),
  });

  function resetForm() { setForm(EMPTY_FORM); setEditId(null); setShowForm(false); }

  function startEdit(exp: any) {
    setForm({
      date:        exp.date.split("T")[0] ?? today,
      category:    exp.category,
      amount:      exp.amount.toString(),
      description: exp.description ?? "",
      paymentMode: exp.paymentMode,
      vendor:      exp.vendor ?? "",
      tags:        (exp.tags ?? []).join(", "),
      notes:       exp.notes ?? "",
      receiptUrl:  exp.receiptUrl ?? "",
    });
    setEditId(exp.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSubmit() {
    const payload = {
      date:        form.date,
      category:    form.category,
      amount:      parseFloat(form.amount),
      description: form.description || undefined,
      paymentMode: form.paymentMode,
      vendor:      form.vendor      || undefined,
      receiptUrl:  form.receiptUrl  || undefined,
      tags:        form.tags ? form.tags.split(",").map(t => t.trim()).filter(Boolean) : [],
      notes:       form.notes       || undefined,
    };
    if (editId) update.mutate({ id: editId, ...payload });
    else        create.mutate(payload);
  }

  const filtered = expenses.filter(e =>
    !search ||
    (e.description ?? "").toLowerCase().includes(search.toLowerCase()) ||
    e.category.toLowerCase().includes(search.toLowerCase()) ||
    (e.vendor ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const inputCls = "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:border-violet-500 focus:bg-white focus:outline-none transition";

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Total: <strong className="text-red-600">{fmtCurrency(summary?.total ?? 0)}</strong>
            {" · "}{summary?.count ?? 0} entries
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowRecurring(v => !v)} className="rounded-xl h-9 text-xs">
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Recurring
          </Button>
          <Button onClick={() => { setShowForm(v => !v); setEditId(null); setForm(EMPTY_FORM); }}
            className="rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold h-9 px-4 text-sm">
            <Plus className="w-4 h-4 mr-1.5" /> Add Expense
          </Button>
        </div>
      </div>

      <div className="px-8 py-6 space-y-5">

        {/* Add / Edit form */}
        {showForm && (
          <div className="bg-white rounded-2xl border border-violet-100 shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-gray-900">{editId ? "Edit Expense" : "New Expense"}</h2>
              <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Date *</label>
                <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Category *</label>
                <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value as any }))} className={inputCls}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{CAT_EMOJI[c]} {c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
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
                  {PAYMENT_MODES.map(m => <option key={m} value={m}>{PM_LABEL[m]}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Vendor / Paid To</label>
                <input value={form.vendor} onChange={e => setForm(p => ({ ...p, vendor: e.target.value }))}
                  placeholder="e.g. Amazon, Landlord" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Tags (comma-separated)</label>
                <input value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))}
                  placeholder="e.g. q1, urgent" className={inputCls} />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
                <input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="What was this expense for?" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Receipt</label>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => document.getElementById("receipt-upload")?.click()}
                    disabled={uploading} className="rounded-xl h-10 text-xs flex-1">
                    {uploading ? "Uploading..." : form.receiptUrl ? "Receipt ✓" : "Upload Receipt"}
                  </Button>
                  <input id="receipt-upload" type="file" accept="image/*,.pdf" className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (!f) return; setUploading(true); void startUpload([f]); e.target.value = ""; }} />
                </div>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Notes</label>
              <textarea rows={2} value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                placeholder="Any additional notes..." className={`${inputCls} resize-none`} />
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={resetForm} className="flex-1 rounded-xl h-10">Cancel</Button>
              <Button onClick={handleSubmit}
                disabled={!form.amount || !form.date || create.isPending || update.isPending}
                className="flex-1 rounded-xl h-10 bg-violet-600 hover:bg-violet-500 text-white font-bold">
                {create.isPending || update.isPending ? "Saving..." : editId ? "Update Expense" : "Save Expense"}
              </Button>
            </div>
          </div>
        )}

        {/* Recurring panel */}
        {showRecurring && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-gray-400" /> Recurring Expenses
            </h2>
            {recurring.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">No recurring expenses set up.</p>
            ) : (
              <div className="space-y-2.5">
                {recurring.map(r => (
                  <div key={r.id} className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3">
                    <span className="text-lg">{CAT_EMOJI[r.category] ?? "📎"}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900">{r.description}</p>
                      <p className="text-xs text-gray-400 capitalize">
                        {r.frequency} · {fmtCurrency(r.amount)} · Next: {new Date(r.nextDue).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </p>
                    </div>
                    <button onClick={() => delRecurring.mutate({ id: r.id })}
                      className="text-gray-400 hover:text-red-500 transition p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-40">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search expenses..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 pl-9 pr-4 py-2.5 text-sm focus:border-violet-500 focus:outline-none transition" />
            </div>
            <input type="date" value={filterFrom} onChange={e => setFilterFrom(e.target.value)}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none transition" />
            <input type="date" value={filterTo} onChange={e => setFilterTo(e.target.value)}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none transition" />
            <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none transition">
              <option value="">All Categories</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{CAT_EMOJI[c]} {c}</option>)}
            </select>
            <select value={filterMode} onChange={e => setFilterMode(e.target.value)}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none transition">
              <option value="">All Modes</option>
              {PAYMENT_MODES.map(m => <option key={m} value={m}>{PM_LABEL[m]}</option>)}
            </select>
          </div>
        </div>

        {/* Category summary pills */}
        {summary && Object.keys(summary.byCategory).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {Object.entries(summary.byCategory)
              .sort((a, b) => b[1] - a[1])
              .map(([cat, amt]) => (
                <span key={cat}
                  className="flex items-center gap-1.5 bg-white border border-gray-100 rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm">
                  {CAT_EMOJI[cat] ?? "📎"}
                  <span className="capitalize">{cat}</span>
                  <span className="text-red-500 font-black">{fmtCurrency(amt)}</span>
                </span>
              ))}
          </div>
        )}

        {/* Expense list */}
        {isLoading ? (
          <div className="flex justify-center py-16">
            <div className="h-7 w-7 animate-spin rounded-full border-4 border-violet-600 border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <CreditCard className="w-10 h-10 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400 font-medium">No expenses found</p>
            <Button onClick={() => setShowForm(true)} className="mt-4 rounded-xl bg-violet-600 text-white text-sm font-bold h-9 px-5">
              <Plus className="w-4 h-4 mr-1.5" /> Add Expense
            </Button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="grid grid-cols-12 gap-2 px-5 py-3 bg-gray-50 text-xs font-bold text-gray-500 uppercase">
              <span className="col-span-1">Date</span>
              <span className="col-span-2">Category</span>
              <span className="col-span-3">Description</span>
              <span className="col-span-2">Vendor</span>
              <span className="col-span-1">Mode</span>
              <span className="col-span-2 text-right">Amount</span>
              <span className="col-span-1 text-right">Actions</span>
            </div>
            {filtered.map((exp, i) => (
              <div key={exp.id}
                className={`grid grid-cols-12 gap-2 px-5 py-3.5 items-center ${i > 0 ? "border-t border-gray-100" : ""}`}>
                <span className="col-span-1 text-xs text-gray-400">
                  {new Date(exp.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </span>
                <span className="col-span-2 text-sm font-semibold text-gray-700 flex items-center gap-1.5 capitalize">
                  {CAT_EMOJI[exp.category] ?? "📎"} {exp.category}
                </span>
                <span className="col-span-3 text-sm text-gray-600 truncate">{exp.description ?? "—"}</span>
                <span className="col-span-2 text-xs text-gray-400 truncate">{exp.vendor ?? "—"}</span>
                <span className="col-span-1 text-xs text-gray-400 capitalize">{PM_LABEL[exp.paymentMode]}</span>
                <span className="col-span-2 text-sm font-bold text-red-600 text-right">{fmtCurrency(exp.amount)}</span>
                <div className="col-span-1 flex justify-end gap-1">
                  {/** biome-ignore lint/nursery/useSortedClasses: <explanation> */}
{/** biome-ignore lint/a11y/useButtonType: <explanation> */}
<button onClick={() => startEdit(exp)} className="text-gray-400 hover:text-violet-600 transition p-1">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {/** biome-ignore lint/nursery/useSortedClasses: <explanation> */}
{/** biome-ignore lint/a11y/useButtonType: <explanation> */}
<button onClick={() => del.mutate({ id: exp.id })} className="text-gray-400 hover:text-red-500 transition p-1">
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
