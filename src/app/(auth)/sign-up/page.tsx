
// ============================================================
// src/app/(auth)/sign-up/page.tsx
// ============================================================
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signUp } from "@/server/better-auth/client";
import { TrendingUp } from "lucide-react";

const ROLES = [
  { value: "owner",      label: "Business Owner",  emoji: "🏢", desc: "Full access to all features" },
  { value: "accountant", label: "Accountant",       emoji: "📊", desc: "Manage expenses & reports"   },
];

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "", email: "", password: "", confirmPassword: "",
    businessName: "", role: "owner",
  });
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) { setError("Passwords do not match"); return; }
    if (form.password.length < 6) { setError("Password must be at least 6 characters"); return; }
    setLoading(true);
    const { error } = await signUp.email({ name: form.name, email: form.email, password: form.password });
    if (error) { setError(error.message ?? "Registration failed"); setLoading(false); return; }
    await fetch("/api/auth/set-role", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: form.role }),
    });
    router.push("/dashboard");
    setLoading(false);
  }

  return (
    <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8">
      <div className="flex flex-col items-center mb-6">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center mb-4 shadow-lg">
          <TrendingUp className="w-7 h-7 text-white" />
        </div>
        <h1 className="text-2xl font-black text-gray-900" style={{ fontFamily: "'Syne', sans-serif" }}>Join ExpenseIQ</h1>
        <p className="text-sm text-gray-400 mt-1">Start tracking your business finances</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
            <input type="text" required value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none transition" />
          </div>
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Business Name</label>
            <input type="text" value={form.businessName}
              onChange={e => setForm(p => ({ ...p, businessName: e.target.value }))}
              placeholder="Optional"
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none transition" />
          </div>
        </div>
        <div>
          {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
          <input type="email" required value={form.email}
            onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none transition" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Password</label>
            <input type="password" required minLength={6} value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none transition" />
          </div>
          <div>
            {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-1">Confirm</label>
            <input type="password" required value={form.confirmPassword}
              onChange={e => setForm(p => ({ ...p, confirmPassword: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm focus:border-violet-500 focus:outline-none transition" />
          </div>
        </div>

        <div>
          {/** biome-ignore lint/a11y/noLabelWithoutControl: <explanation> */}
<label className="block text-xs font-semibold text-gray-700 mb-2">I am a</label>
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map(r => (
              <button key={r.value} type="button" onClick={() => setForm(p => ({ ...p, role: r.value }))}
                className={`flex items-center gap-2.5 rounded-xl border-2 px-3 py-2.5 text-left transition ${
                  form.role === r.value ? "border-violet-500 bg-violet-50" : "border-gray-200 hover:border-gray-300"
                }`}>
                <span className="text-xl">{r.emoji}</span>
                <div>
                  <p className={`text-xs font-bold ${form.role === r.value ? "text-violet-700" : "text-gray-700"}`}>{r.label}</p>
                  <p className="text-[10px] text-gray-400">{r.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-sm text-red-500 bg-red-50 rounded-xl px-3 py-2">{error}</p>}
        <button type="submit" disabled={loading}
          className="w-full rounded-xl py-3.5 text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 transition shadow-md">
          {loading ? "Creating account..." : "Create Account"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-gray-400">
        Have an account?{" "}
        <Link href="/sign-in" className="text-violet-600 font-semibold hover:underline">Sign in</Link>
      </p>
    </div>
  );
}

