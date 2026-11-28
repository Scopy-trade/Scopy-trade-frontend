"use client";

import { useCallback, useEffect, useState } from "react";
import { SettlementInvoice, tradeService } from "@/lib/api/trades";
import ProfitShareCard from "./ProfitShareCard";

const button = "rounded-lg border border-white/15 px-4 py-2 text-sm hover:border-secondary/40 disabled:opacity-40";
const date = (value?: string) => value ? new Date(value).toLocaleString() : "—";

export default function SettlementsScreen() {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [history, setHistory] = useState<{ rows: SettlementInvoice[]; pages: number; total: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refreshHistory = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const result = await tradeService.getSettlementHistory(page);
        if (active) {
          setHistory({ rows: result.settlements, pages: result.pagination.pages, total: result.pagination.total });
          setError("");
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Could not load settlement history.");
      } finally { if (active) setLoading(false); }
    }
    void load();
    const refresh = () => { if (!document.hidden) void load(); };
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("notifications-updated", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("notifications-updated", refresh);
    };
  }, [page, revision]);

  function changePage(next: number) { setLoading(true); setError(""); setPage(next); }

  return <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-8">
    <header>
      <h1 className="text-3xl font-bold text-slate-100">Settlements</h1>
      <p className="mt-2 text-sm text-slate-400">Pay your profit-share fees and review your settlement history.</p>
    </header>
    <ProfitShareCard onStatusChange={refreshHistory} />
    <section aria-labelledby="settlement-history-title" className="overflow-hidden rounded-xl border border-white/10 bg-surface-container-low">
      <div className="border-b border-white/10 p-5">
        <h2 id="settlement-history-title" className="text-lg font-bold">Settlement history</h2>
        <p className="mt-1 text-xs text-slate-400">{history ? `${history.total} invoices` : "Invoices and confirmed payments"} · Amounts are in USDT on TRON (TRC-20).</p>
      </div>
      {error ? <div role="alert" className="p-6 text-sm text-red-300">{error} <button className="underline" onClick={() => { setLoading(true); setError(""); setRevision(value => value + 1); }}>Retry</button></div>
        : loading ? <p role="status" className="p-8 text-slate-400">Loading settlement history...</p>
        : !history?.rows.length ? <p className="p-8 text-sm text-slate-400">No settlement invoices yet. Your first invoice appears when your fees reach the settlement minimum.</p>
        : <div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left text-sm">
          <thead className="bg-white/5 text-xs text-slate-400"><tr><th className="p-4">Invoice / created</th><th className="p-4">Amount</th><th className="p-4">Status</th><th className="p-4">Paid at</th><th className="p-4">Transaction</th></tr></thead>
          <tbody>{history.rows.map(invoice => <tr key={invoice._id} className="border-t border-white/5 align-top">
            <td className="p-4"><p className="break-all font-mono text-xs text-slate-200">{invoice.memo || invoice._id}</p><time className="mt-2 block text-xs text-slate-400">{date(invoice.createdAt)}</time></td>
            <td className="whitespace-nowrap p-4 font-bold tabular-nums">{invoice.amount}</td>
            <td className="p-4"><span className={`inline-block rounded-full px-3 py-1 text-xs ${invoice.status === "COMPLETED" ? "bg-secondary/10 text-secondary" : "bg-amber-400/10 text-amber-300"}`}>{invoice.status === "COMPLETED" ? "Paid" : invoice.status === "AWAITING_PAYMENT" ? "Awaiting payment" : invoice.status === "REVIEW" ? "Needs review" : invoice.status.replaceAll("_", " ").toLowerCase()}</span></td>
            <td className="p-4 text-xs text-slate-400">{date(invoice.completedAt)}</td>
            <td className="max-w-64 break-all p-4 font-mono text-xs text-slate-400">{invoice.transactionId || "—"}</td>
          </tr>)}</tbody>
        </table></div>}
      {history && history.pages > 1 && <nav aria-label="Settlement history pages" className="flex items-center justify-between gap-3 border-t border-white/10 p-4">
        <button className={button} disabled={loading || page <= 1} onClick={() => changePage(page - 1)}>Previous</button>
        <span className="text-sm text-slate-400">Page {page} of {history.pages}</span>
        <button className={button} disabled={loading || page >= history.pages} onClick={() => changePage(page + 1)}>Next</button>
      </nav>}
    </section>
  </div>;
}
