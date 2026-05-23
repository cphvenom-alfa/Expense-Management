
// ============================================================
// src/components/app-sidebar.tsx
// ============================================================
"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  TrendingUp, LayoutDashboard, CreditCard, DollarSign,
  BarChart3, PiggyBank, Settings, LogOut, FileText,
} from "lucide-react";
import { signOut } from "@/server/better-auth/client";
import { api } from "@/trpc/react";

const NAV = [
  { href: "/dashboard",  label: "Dashboard",  icon: LayoutDashboard },
  { href: "/expenses",   label: "Expenses",   icon: CreditCard      },
  { href: "/income",     label: "Income",     icon: DollarSign      },
  { href: "/reports",    label: "Reports",    icon: BarChart3       },
  { href: "/budgets",    label: "Budgets",    icon: PiggyBank       },
  { href: "/settings",   label: "Settings",   icon: Settings        },
];

export function AppSidebar() {
  const pathname = usePathname();
  const router   = useRouter();
  const { data: me } = api.profile.me.useQuery();

  return (
    <aside className="w-60 h-full bg-slate-900 flex flex-col shrink-0">
      <div className="px-5 py-5 border-b border-slate-700/50">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-sm">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-black text-white leading-tight" style={{ fontFamily: "'Syne', sans-serif" }}>ExpenseIQ</p>
            <p className="text-[10px] text-slate-400 leading-tight">{me?.businessName ?? "Business Finance"}</p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {NAV.map(item => {
          const Icon     = item.icon;
          const isActive = item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-violet-600/30 text-violet-300"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`}>
              <Icon style={{ width: 17, height: 17 }} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-700/50 p-3">
        {me && (
          <div className="flex items-center gap-2.5 px-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-violet-600/30 flex items-center justify-center text-sm font-bold text-violet-300 overflow-hidden shrink-0">
              {me.image
                ? <img src={me.image} alt="" className="w-full h-full object-cover" />
                : me.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-300 truncate">{me.name}</p>
              <p className="text-[10px] text-slate-500 capitalize">{me.role}</p>
            </div>
          </div>
        )}
        <button type="button"
          onClick={() => signOut().then(() => router.push("/sign-in"))}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-slate-500 hover:bg-slate-800 hover:text-slate-300 transition">
          <LogOut style={{ width: 14, height: 14 }} /> Sign out
        </button>
      </div>
    </aside>
  );
}
