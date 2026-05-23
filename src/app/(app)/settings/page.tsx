
// ============================================================
/** biome-ignore-all lint/a11y/noLabelWithoutControl: <explanation> */
// src/app/(app)/settings/page.tsx
// ============================================================
"use client";
import { useState, useEffect } from "react";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import { Settings, Shield, Clock } from "lucide-react";

const CURRENCIES = ["INR","USD","EUR","GBP","AED","SGD","AUD","CAD","JPY"];
const BIZ_TYPES  = [
  "Retail","Wholesale","Manufacturing","Services","Consulting",
  "Restaurant","E-commerce","Freelance","Agency","Other",
];

export default function SettingsPage() {
  const utils = api.useUtils();
  const { data: me, isLoading } = api.profile.me.useQuery();
  const [form, setForm] = useState({
    name: "", businessName: "", businessType: "",
    address: "", currency: "INR", phone: "",
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (me) {
      setForm({
        name:         me.name         ?? "",
        businessName: me.businessName ?? "",
        businessType: me.businessType ?? "",
        address:      me.address      ?? "",
        currency:     me.currency     ?? "INR",
        phone:        me.phone        ?? "",
      });
    }
  }, [me]);

  const update = api.profile.update.useMutation({
    onSuccess: () => {
      void utils.profile.me.invalidate();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
  });

  const { data: auditLogs = [] } = api.profile.auditLogs.useQuery({ limit: 30 });

  const inputCls = "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm focus:border-violet-500 focus:bg-white focus:outline-none transition";

  if (isLoading) return (
    <div className="flex-1 flex items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border-4 border-violet-600 border-t-transparent" />
    </div>
  );

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Settings className="w-6 h-6 text-violet-600" /> Settings
        </h1>
        <p className="text-sm text-gray-400 mt-0.5">Manage your profile and preferences</p>
      </div>

      <div className="px-8 py-6 max-w-2xl space-y-6">

        {/* Profile */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
          <h2 className="font-bold text-gray-900">Profile & Business</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Your Name</label>
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Phone</label>
              <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                placeholder="+91..." className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Business Name</label>
              <input value={form.businessName} onChange={e => setForm(p => ({ ...p, businessName: e.target.value }))}
                placeholder="Your business name" className={inputCls} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Business Type</label>
              <select value={form.businessType} onChange={e => setForm(p => ({ ...p, businessType: e.target.value }))} className={inputCls}>
                <option value="">Select type</option>
                {BIZ_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Currency</label>
              <select value={form.currency} onChange={e => setForm(p => ({ ...p, currency: e.target.value }))} className={inputCls}>
                {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Address</label>
              <input value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))}
                placeholder="Business address" className={inputCls} />
            </div>
          </div>
          <Button onClick={() => update.mutate(form)} disabled={update.isPending}
            className="rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold h-11 px-8">
            {saved ? "Saved ✓" : update.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>

        {/* Account info */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Shield className="w-4 h-4 text-gray-400" /> Account Security
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-gray-700">Email Address</p>
                <p className="text-xs text-gray-400">{me?.email}</p>
              </div>
              <span className="text-xs text-green-600 font-bold bg-green-100 rounded-full px-2.5 py-1">Verified</span>
            </div>
            <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-gray-700">Role</p>
                <p className="text-xs text-gray-400 capitalize">{me?.role}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Audit log */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-400" /> Activity Log
          </h2>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">No activity yet</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {auditLogs.map(log => (
                <div key={log.id} className="flex items-start gap-3 py-2 border-b border-gray-50 last:border-0">
                  <div className="w-2 h-2 rounded-full bg-violet-400 mt-1.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-700">
                      {log.action} <span className="font-normal text-gray-500 capitalize">{log.entity}</span>
                    </p>
                    {log.newValue && (
                      <p className="text-[10px] text-gray-400 font-mono truncate">{log.newValue}</p>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-400 shrink-0">
                    {new Date(log.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}


