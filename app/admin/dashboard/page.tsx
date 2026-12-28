"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { adminApi } from "@/lib/api/client";
import { adminTradeService } from "@/lib/api/admin";

type Summary = { users: number; activeTrades: number; historicalTrades: number; referrals: number; specialists: number; earnings: number; pendingEarnings: number };
type UserListResponse = { total: number; stats: { totalUsers: number } };
type ReferralResponse = { total: number; specialists: Array<{ _id: string }> };
type AuditResponse = { logs: Array<{ _id: string; action: string; timestamp: string; admin?: string | { firstName?: string; lastName?: string }; userId?: string | { firstName?: string; lastName?: string }; targetType?: string }> };
const money = (value: number) => `${value.toLocaleString(undefined, { maximumFractionDigits: 2 })} USDT`;
const dateLabel = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
const personLabel = (person: AuditResponse["logs"][number]["admin"]) => typeof person === "object" && person ? [person.firstName, person.lastName].filter(Boolean).join(" ") : "System";

function Metric({ label, value, note, icon, accent = "text-[#4edea3]" }: { label: string; value: string; note: string; icon: string; accent?: string }) {
  return <article className="group relative overflow-hidden rounded-2xl border border-white/5 bg-[#131b2e] p-5 transition-colors hover:border-white/10"><span className={`material-symbols-outlined absolute right-4 top-4 text-4xl opacity-10 ${accent}`}>{icon}</span><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8f9098]">{label}</p><p className="mt-3 text-2xl font-black tracking-tight text-[#dae2fd] sm:text-3xl">{value}</p><p className="mt-2 text-xs text-[#8f9098]">{note}</p></article>;
}

export default function OverviewPage() {
  const [data, setData] = useState<Summary | null>(null);
  const [activity, setActivity] = useState<AuditResponse["logs"]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true); setError("");
      try {
        const [users, active, history, earnings, referrals, logs] = await Promise.all([
          adminApi.get<UserListResponse>("/dashboard/users", { params: { page: 1, limit: 1 } }),
          adminTradeService.getTrades({ page: 1, limit: 1, status: "active" }),
          adminTradeService.getTrades({ page: 1, limit: 1, status: "history" }),
          adminTradeService.getEarnings({ category: "actual", page: 1, limit: 1 }),
          adminApi.get<ReferralResponse>("/dashboard/growth-specialists/referrals", { params: { page: 1, limit: 1 } }),
          adminApi.get<AuditResponse>("/dashboard/audit-logs", { params: { page: 1, limit: 6 } }),
        ]);
        if (cancelled) return;
        setData({ users: users.stats.totalUsers, activeTrades: active.pagination.total, historicalTrades: history.pagination.total, referrals: referrals.total, specialists: referrals.specialists.length, earnings: earnings.summary.actualAmount, pendingEarnings: earnings.summary.prospectiveAmount });
        setActivity(logs.logs);
      } catch (reason) { if (!cancelled) setError(reason instanceof Error ? reason.message : "Dashboard data could not be loaded."); }
      finally { if (!cancelled) setLoading(false); }
    }
    void load(); return () => { cancelled = true; };
  }, []);

  const tiles = [
    ["Registered accounts", data ? data.users.toLocaleString() : "—", "All roles across the platform", "groups"],
    ["Open positions", data ? data.activeTrades.toLocaleString() : "—", "Pending and filled trades", "show_chart"],
    ["Trade history", data ? data.historicalTrades.toLocaleString() : "—", "Closed, cancelled, and failed", "history"],
    ["Attributed referrals", data ? data.referrals.toLocaleString() : "—", `${data?.specialists ?? 0} Growth Specialists`, "campaign"],
  ] as const;
  return <div className="mx-auto max-w-[1600px] space-y-7 py-3">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#4edea3]">Platform operations</p><h1 className="mt-2 text-3xl font-black tracking-tight text-[#dae2fd]">Dashboard overview</h1><p className="mt-2 text-sm text-[#8f9098]">A live snapshot of members, trading activity, referrals, and platform revenue.</p></div><div className="rounded-xl border border-white/5 bg-[#131b2e] px-4 py-3 text-xs text-[#8f9098]">{loading ? "Refreshing live data…" : `Updated ${new Intl.DateTimeFormat(undefined, { timeStyle: "short" }).format(new Date())}`}</div></header>
    {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ffb4ab]/15 bg-[#93000a]/10 px-4 py-3 text-sm text-[#ffb4ab]">{error}<button onClick={() => window.location.reload()} className="font-bold underline">Retry</button></div>}
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{tiles.map(([label, value, note, icon]) => <Metric key={label} label={label} value={loading ? "…" : value} note={note} icon={icon} />)}</section>
    <section className="grid gap-5 xl:grid-cols-[1.4fr_0.9fr]"><article className="overflow-hidden rounded-2xl border border-white/5 bg-[#131b2e]"><div className="flex items-center justify-between border-b border-white/5 px-5 py-4"><div><h2 className="font-bold text-[#dae2fd]">Recent administrative activity</h2><p className="mt-1 text-xs text-[#8f9098]">Latest recorded actions across the platform</p></div><Link href="/admin/dashboard/logs" className="text-xs font-bold text-[#4edea3] hover:underline">Open audit log <span aria-hidden="true">→</span></Link></div><div className="divide-y divide-white/5">{loading ? <p className="p-8 text-center text-sm text-[#8f9098]">Loading activity…</p> : activity.length ? activity.map(log => <div key={log._id} className="flex items-center gap-3 px-5 py-4"><span className="material-symbols-outlined rounded-xl bg-[#0b1326] p-2 text-lg text-[#4edea3]">security</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold capitalize text-[#dae2fd]">{log.action.replace(/[_-]/g, " ")}</p><p className="mt-1 truncate text-xs text-[#8f9098]">{personLabel(log.admin)} · {log.targetType || "Platform record"}</p></div><time className="shrink-0 text-[10px] text-[#8f9098]">{dateLabel(log.timestamp)}</time></div>) : <p className="p-8 text-center text-sm text-[#8f9098]">No recent activity has been recorded.</p>}</div></article>
      <article className="rounded-2xl border border-white/5 bg-[#131b2e] p-5"><div className="flex items-start justify-between"><div><h2 className="font-bold text-[#dae2fd]">Platform earnings</h2><p className="mt-1 text-xs text-[#8f9098]">Copy trade profit share</p></div><span className="material-symbols-outlined rounded-xl bg-[#00311f] p-2 text-[#4edea3]">payments</span></div><div className="mt-6 space-y-4"><div className="rounded-xl bg-[#0b1326] p-4"><p className="text-[10px] font-bold uppercase tracking-widest text-[#8f9098]">Collected fees</p><p className="mt-2 text-2xl font-black text-[#4edea3]">{loading ? "—" : money(data?.earnings || 0)}</p></div><div className="rounded-xl bg-[#0b1326] p-4"><p className="text-[10px] font-bold uppercase tracking-widest text-[#8f9098]">Awaiting collection</p><p className="mt-2 text-2xl font-black text-amber-300">{loading ? "—" : money(data?.pendingEarnings || 0)}</p></div></div><Link href="/admin/dashboard/earnings" className="mt-5 inline-flex text-xs font-bold text-[#4edea3] hover:underline">Review earnings →</Link></article></section>
    <section><div className="mb-3"><h2 className="text-sm font-bold text-[#dae2fd]">Operations shortcuts</h2><p className="mt-1 text-xs text-[#8f9098]">Jump to the tools used most often.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["User management", "Review platform accounts", "group", "/admin/dashboard/user-management"], ["Growth referrals", "Monitor referred registrations", "campaign", "/admin/dashboard/growth-specialists"], ["Trade history", "Inspect completed positions", "history", "/admin/dashboard/trade-history"], ["Withdrawals", "Review payout requests", "account_balance", "/admin/dashboard/withdrawals"]].map(([title, subtitle, icon, href]) => <Link key={href} href={href} className="group flex items-center gap-4 rounded-2xl border border-white/5 bg-[#131b2e] p-4 transition-colors hover:border-[#4edea3]/20 hover:bg-[#171f33]"><span className="material-symbols-outlined rounded-xl bg-[#0b1326] p-3 text-[#4edea3]">{icon}</span><span className="min-w-0 flex-1"><span className="block text-sm font-bold text-[#dae2fd]">{title}</span><span className="mt-1 block text-xs text-[#8f9098]">{subtitle}</span></span><span className="text-[#8f9098] transition-transform group-hover:translate-x-1 group-hover:text-[#4edea3]">→</span></Link>)}</div></section>
  </div>;
}
