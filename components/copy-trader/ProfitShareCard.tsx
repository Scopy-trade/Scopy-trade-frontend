"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ProfitShareSummary, tradeService } from "@/lib/api/trades";

export default function ProfitShareCard({ onStatusChange }: { onStatusChange?: (summary: ProfitShareSummary) => void }) {
  const [summary, setSummary] = useState<ProfitShareSummary | null>(null);
  const [hash, setHash] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [showPayment, setShowPayment] = useState(false);
  const [fetchingPayment, setFetchingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [loadError, setLoadError] = useState(false);
  const load = useCallback(async () => {
    const result = await tradeService.getProfitShare();
    setSummary(result.profitShare);
    setLoadError(false);
    onStatusChange?.(result.profitShare);
  }, [onStatusChange]);
  useEffect(() => {
    async function refresh() {
      try { await load(); }
      catch { setLoadError(true); }
    }
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 30_000);
    return () => window.clearInterval(timer);
  }, [load]);
  async function fetchPaymentDetails() {
    setFetchingPayment(true);
    setPaymentError("");
    setShowPayment(false);
    try {
      const result = await tradeService.getProfitShare();
      setSummary(result.profitShare);
      setLoadError(false);
      onStatusChange?.(result.profitShare);
      if (!result.profitShare.settlement) {
        setPaymentError("There is no payable invoice yet. Payment details become available when your settlement reaches the minimum.");
        return;
      }
      setShowPayment(true);
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : "Could not fetch payment details. Please try again.");
    } finally { setFetchingPayment(false); }
  }
  async function verify() {
    if (!summary?.settlement) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await tradeService.verifySettlement(summary.settlement._id, hash.trim());
      setSummary(result.profitShare);
      onStatusChange?.(result.profitShare);
      setHash(""); setMessage(result.message);
      window.dispatchEvent(new Event("notifications-updated"));
    } catch (error) { setMessage(error instanceof Error ? error.message : "Payment could not be verified yet."); }
    finally { setBusy(false); }
  }
  const invoice = summary?.settlement;
  const required = summary?.settlementRequired || !!invoice;
  const destinationAddress = summary?.paymentInstructions?.destinationAddress || invoice?.destinationAddress || "";
  const input = "w-full rounded-lg border border-white/15 bg-surface-container-highest px-3 py-2 text-sm text-slate-100";
  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setMessage(`${label} copied.`); }
    catch { setMessage(`Could not copy ${label.toLowerCase()}. Select the field and copy it manually.`); }
  }
  return <section id="settlement" className={`space-y-4 rounded-xl border p-5 ${required ? "border-amber-400/30 bg-amber-400/10" : "border-white/10"}`}>
    <div><h2 className="text-sm font-bold text-slate-300">Profit-share settlement</h2>
      <p className="mt-1 text-2xl font-bold">{loadError ? "Unavailable" : summary ? `${Number(summary.pendingAmount).toFixed(2)} USDT accrued` : "Loading settlement..."}</p>
      <p className="mt-2 text-sm text-slate-400">20% of profitable copied trades: 10% for the pro trader and 10% for the platform. Settlement is due at {summary?.threshold || "10.00"} USDT.</p>
      {required && <p className="mt-2 text-amber-300">New copied trades are paused until your payment is confirmed.</p>}
    </div>
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" disabled={fetchingPayment || busy} aria-expanded={showPayment} aria-controls="settlement-payment" onClick={() => void fetchPaymentDetails()} className="rounded-lg bg-secondary px-4 py-2 text-sm font-bold text-on-secondary disabled:opacity-50">{fetchingPayment ? "Fetching payment details..." : "Get payment details"}</button>
      <Link href="/dashboard/copy-trader/settlements" className="text-sm text-secondary underline">Settlement history</Link>
    </div>
    {paymentError && <p role="alert" className="text-sm text-amber-300">{paymentError}</p>}
    {loadError && <p role="alert" className="text-sm text-red-300">Settlement details are unavailable. <button type="button" className="underline" onClick={() => { void load().catch(() => setLoadError(true)); }}>Retry</button></p>}
    {invoice && showPayment && !loadError && <div id="settlement-payment" className="space-y-4 rounded-lg border border-white/10 p-4">
      <h3 className="font-bold text-slate-100">Payment details</h3>
      <dl className="grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-slate-400">Exact amount to receive</dt><dd className="mt-1 font-bold">{invoice.amount} USDT</dd></div><div><dt className="text-slate-400">Network</dt><dd className="mt-1 font-bold">{summary?.paymentInstructions?.network || "TRON (TRC-20)"}</dd></div></dl>
      <p className="text-sm">Send exactly <strong>{invoice.amount} USDT</strong> using <strong>TRON (TRC-20)</strong>. You pay all network and exchange transfer fees separately. Ensure the full invoice amount arrives; keep TRX in your wallet for gas.</p>
      <label className="block space-y-1 text-xs text-slate-400"><span>Platform receiving wallet</span><input readOnly value={destinationAddress} onFocus={event => event.target.select()} className={input} /></label>
      <button type="button" className="text-sm text-secondary underline" onClick={() => void copy(destinationAddress, "Wallet address")}>Copy wallet address</button>
      <label className="block space-y-1 text-xs text-slate-400"><span>Payment memo - include if your wallet supports it</span><input readOnly value={invoice.memo} onFocus={event => event.target.select()} className={input} /></label>
      <button type="button" className="text-sm text-secondary underline" onClick={() => void copy(invoice.memo, "Payment memo")}>Copy memo</button>
      <p className="text-xs text-slate-400">Payments with the invoice memo are checked automatically. If your wallet or exchange cannot include a memo, submit the transaction hash below. This invoice amount stays fixed; fees from trades closing later may require another settlement.</p>
    </div>}
    {invoice && !loadError && <div className="space-y-4 rounded-lg border border-white/10 p-4">
      <h3 className="font-bold text-slate-100">Already paid? Verify your payment</h3>
      <p className="text-sm text-slate-400">Paste the TRON transaction hash for this {invoice.amount} USDT invoice. Once confirmed, the payment is linked to your settlement and appears in your history.</p>
      <form className="space-y-3" onSubmit={event => { event.preventDefault(); void verify(); }}>
        <label className="block space-y-1 text-xs text-slate-400"><span>Transaction hash</span><input required disabled={busy} pattern="(0[xX])?[a-fA-F0-9]{64}" maxLength={66} value={hash} onChange={event => setHash(event.target.value.trim())} className={input} placeholder="Paste your TRON transaction hash" /></label>
        <p className="text-xs text-slate-400">No wallet signature is needed. A valid payment without a memo is credited to the first account that successfully submits and claims its hash.</p>
        <button disabled={busy || !hash.trim()} className="rounded-lg bg-secondary px-4 py-2 text-sm font-bold text-on-secondary disabled:opacity-50">{busy ? "Verifying..." : "Verify payment"}</button>
      </form>
    </div>}
    {required && !invoice && <p className="text-sm text-amber-300">Your settlement needs review. Please contact support before sending payment.</p>}
    {message && <p role="status" className="text-sm text-slate-300">{message}</p>}
  </section>;
}
