"use client";

import { ReactNode, useEffect, useRef } from "react";
import { MdClose } from "react-icons/md";
import type { ActiveProTrade } from "@/lib";

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return <div className="min-w-0"><dt className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</dt><dd className="mt-1 break-words font-mono text-sm text-slate-200">{children}</dd></div>;
}

function date(value?: string | null) {
  return value ? new Date(value).toLocaleString() : "Unavailable";
}

export default function TradeHistoryDetailsModal({ trade, onClose }: {
  trade: ActiveProTrade | null;
  onClose: () => void;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const tradeId = trade?._id;

  useEffect(() => {
    if (!tradeId) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const buttons = panel.current?.querySelectorAll<HTMLButtonElement>("button");
      const first = buttons?.[0];
      const last = buttons?.[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [tradeId, onClose]);

  if (!trade) return null;
  const pnl = trade.realizedPnl != null && trade.realizedPnl.trim() !== "" ? Number(trade.realizedPnl) : NaN;
  const hasPnl = Number.isFinite(pnl);
  const pnlColor = !hasPnl || pnl === 0 ? "text-slate-200" : pnl > 0 ? "text-secondary" : "text-tertiary";
  const exchange = typeof trade.exchangeConnectionId === "object"
    ? trade.exchangeConnectionId.label || trade.exchangeConnectionId.exchange : "Unavailable";
  const closedVia = trade.closedVia === "tp" ? "Take profit" : trade.closedVia === "sl" ? "Stop loss" : trade.closedVia === "manual" ? "Manual close" : "Unavailable";

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="trade-history-details-title">
      <button type="button" className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} aria-label="Close trade history details" tabIndex={-1} />
      <section ref={panel} className="relative max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-surface-container shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-white/10 p-6">
          <div className="min-w-0">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">Trade history details</p>
            <h2 id="trade-history-details-title" className="text-3xl font-bold text-slate-100">{trade.pair}</h2>
            <p className="mt-2 break-all font-mono text-xs text-slate-400"><span className="font-sans">Trade ID: </span>{trade.tradeId || "Unavailable"}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-bold uppercase">
              <span className={`rounded px-2 py-1 ${trade.direction === "buy" ? "bg-secondary/10 text-secondary" : "bg-tertiary/10 text-tertiary"}`}>{trade.direction === "buy" ? "Long" : "Short"}</span>
              <span className="rounded bg-white/5 px-2 py-1 text-slate-400">{trade.status}</span>
              <span className="rounded bg-white/5 px-2 py-1 text-slate-400">{trade.tradeOrigin === "copy" ? "Copied trade" : "Pro trade"}</span>
            </div>
          </div>
          <button ref={closeButton} type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-secondary" aria-label="Close"><MdClose size={22} /></button>
        </header>

        <div className="space-y-6 p-6">
          <div className="rounded-xl border border-white/10 bg-surface-container-high p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div><p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Realized P&amp;L</p><p className={`mt-2 break-words font-mono text-2xl font-bold ${pnlColor}`}>{hasPnl ? `${pnl > 0 ? "+" : ""}${trade.realizedPnl} USDT` : "Unavailable"}</p></div>
              <div className="sm:text-right"><p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Result</p><p className={`mt-2 text-sm font-bold capitalize ${pnlColor}`}>{trade.tradeResult || "Unavailable"}</p></div>
            </div>
            {!hasPnl && <p className="mt-3 text-xs text-slate-400">No realized P&amp;L is recorded for this trade.</p>}
          </div>

          <dl className="grid grid-cols-2 gap-5 sm:grid-cols-3">
            <Detail label="Entry fill price">{trade.entryFillPrice ?? "Unavailable"}</Detail>
            <Detail label="Exit price">{trade.exitPrice ?? "Unavailable"}</Detail>
            <Detail label="Quantity">{trade.quantity}</Detail>
            <Detail label="Requested entry">{trade.entryPrice}</Detail>
            <Detail label="Take profit target">{trade.tp}</Detail>
            <Detail label="Stop loss target">{trade.sl}</Detail>
          </dl>

          <dl className="grid gap-5 border-t border-white/10 pt-5 sm:grid-cols-2">
            <Detail label="Created">{date(trade.createdAt)}</Detail>
            <Detail label={trade.status === "cancelled" ? "Cancelled" : trade.status === "failed" ? "Ended" : "Closed"}>{date(trade.closedAt)}</Detail>
            <Detail label="Closure reason">{closedVia}</Detail>
            <Detail label="Exchange">{exchange}</Detail>
            <div className="sm:col-span-2"><Detail label="Exchange order ID">{trade.exchangeOrderId || "Unavailable"}</Detail></div>
          </dl>

          {trade.tradeOrigin === "copy" && <dl className="grid gap-4 rounded-xl border border-white/10 bg-surface-container-high p-4 sm:grid-cols-2">
            <Detail label="Profit-share fee">{trade.platformFee != null ? `${trade.platformFee} USDT` : "Unavailable"}</Detail>
            <Detail label="Settlement status"><span className="capitalize">{trade.feeStatus || "Unavailable"}</span></Detail>
          </dl>}

          {trade.copyStats && <dl className="grid grid-cols-2 gap-4 rounded-xl border border-white/10 bg-surface-container-high p-4">
            <Detail label="Total copies">{trade.copyStats.total}</Detail>
            <Detail label="Profitable copies">{trade.copyStats.profitable}</Detail>
          </dl>}
        </div>
        <footer className="flex justify-end border-t border-white/10 px-6 py-4"><button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-5 py-2 text-sm text-slate-200 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-secondary">Close details</button></footer>
      </section>
    </div>
  );
}
