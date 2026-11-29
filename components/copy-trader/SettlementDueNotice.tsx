"use client";

import Link from "next/link";
import { useSettlementSummary } from "@/lib/hooks/useSettlementSummary";

export default function SettlementDueNotice() {
  const { summary } = useSettlementSummary();
  if (!summary?.settlementRequired && !summary?.settlement) return null;

  return <aside className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4">
    <div><p className="font-bold text-amber-300">Settlement payment due</p><p className="mt-1 text-sm text-slate-300">You owe {summary.pendingAmount} USDT. New copied trades are paused until payment is confirmed.</p></div>
    <Link href="/dashboard/copy-trader/settlements#settlement" className="rounded-lg bg-secondary px-4 py-2 text-sm font-bold text-on-secondary">Pay / verify settlement</Link>
  </aside>;
}
