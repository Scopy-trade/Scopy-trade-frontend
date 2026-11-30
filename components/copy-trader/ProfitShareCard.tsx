"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MdCheck, MdClose, MdContentCopy } from "react-icons/md";
import { ProfitShareSummary, tradeService } from "@/lib/api/trades";

function CopyButton({ value, label }: { value: string; label: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus("idle"), 3000);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return <span className="flex shrink-0 flex-col items-end gap-1">
    <button type="button" disabled={!value} onClick={() => void copy()}
      aria-label={status === "copied" ? `${label} copied` : `Copy ${label.toLowerCase()}`}
      title={`Copy ${label.toLowerCase()}`}
      className="inline-flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-lg px-2 text-secondary transition-colors hover:bg-secondary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary disabled:opacity-40">
      {status === "copied" ? <MdCheck aria-hidden="true" size={20} /> : <MdContentCopy aria-hidden="true" size={20} />}
      {status === "copied" && <span className="text-xs font-semibold">Copied</span>}
    </button>
    <span role="status" className={status === "error" ? "max-w-36 text-xs text-red-300" : "sr-only"}>
      {status === "copied" ? `${label} copied.` : status === "error" ? "Could not copy. Select the value and copy manually." : ""}
    </span>
  </span>;
}

export default function ProfitShareCard({ onStatusChange }: { onStatusChange?: (summary: ProfitShareSummary) => void }) {
  const [summary, setSummary] = useState<ProfitShareSummary | null>(null);
  const [hash, setHash] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [showPayment, setShowPayment] = useState(false);
  const [paymentSummary, setPaymentSummary] = useState<ProfitShareSummary | null>(null);
  const [verified, setVerified] = useState(false);
  const [fetchingPayment, setFetchingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [loadError, setLoadError] = useState(false);
  const paymentDialog = useRef<HTMLDialogElement>(null);
  const paymentOpen = showPayment && !!paymentSummary?.settlement;

  useEffect(() => {
    const dialog = paymentDialog.current;
    if (!paymentOpen || !dialog) return;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [paymentOpen]);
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
        setPaymentError(result.profitShare.settlementRequired
          ? "Your balance requires settlement, but no payable invoice could be generated from your unpaid trade fees. Please contact support to reconcile your settlement records before paying."
          : "There is no payable invoice yet. Payment details become available when your settlement reaches the minimum.");
        return;
      }
      setPaymentSummary(result.profitShare);
      setMessage("");
      setHash("");
      setVerified(false);
      setShowPayment(true);
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : "Could not fetch payment details. Please try again.");
    } finally { setFetchingPayment(false); }
  }
  async function verify() {
    if (!paymentSummary?.settlement || verified) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await tradeService.verifySettlement(paymentSummary.settlement._id, hash.trim());
      setSummary(result.profitShare);
      onStatusChange?.(result.profitShare);
      setHash(""); setMessage(result.message);
      setVerified(result.success);
      window.dispatchEvent(new Event("notifications-updated"));
    } catch (error) { setMessage(error instanceof Error ? error.message : "Payment could not be verified yet."); }
    finally { setBusy(false); }
  }
  const invoice = paymentSummary?.settlement;
  const required = summary?.settlementRequired || !!summary?.settlement;
  const destinationAddress = paymentSummary?.paymentInstructions?.destinationAddress || invoice?.destinationAddress || "";
  const input = "w-full rounded-lg border border-white/15 bg-surface-container-highest px-3 py-2 text-sm text-slate-100";
  return <section id="settlement" className={`space-y-4 rounded-xl border p-5 ${required ? "border-amber-400/30 bg-amber-400/10" : "border-white/10"}`}>
    <div><h2 className="text-sm font-bold text-slate-300">Profit-share settlement</h2>
      <p className="mt-1 text-2xl font-bold">{loadError ? "Unavailable" : summary ? `${Number(summary.pendingAmount).toFixed(2)} USDT accrued` : "Loading settlement..."}</p>
      <p className="mt-2 text-sm text-slate-400">20% of profitable copied trades: 10% for the pro trader and 10% for the platform. Settlement is due at {summary?.threshold || "10.00"} USDT.</p>
      {required && <p className="mt-2 text-amber-300">New copied trades are paused until your payment is confirmed.</p>}
    </div>
    <div className="flex flex-wrap items-center gap-4">
      <button type="button" disabled={fetchingPayment || busy} aria-haspopup="dialog" aria-expanded={paymentOpen} aria-controls="settlement-payment" onClick={() => void fetchPaymentDetails()} className="rounded-lg bg-secondary px-4 py-2 text-sm font-bold text-on-secondary disabled:opacity-50">{fetchingPayment ? "Fetching payment details..." : "Get payment details"}</button>
      <Link href="/dashboard/copy-trader/settlements" className="text-sm text-secondary underline">Settlement history</Link>
    </div>
    {paymentError && <p role="alert" className="text-sm text-amber-300">{paymentError}</p>}
    {loadError && <p role="alert" className="text-sm text-red-300">Settlement details are unavailable. <button type="button" className="underline" onClick={() => { void load().catch(() => setLoadError(true)); }}>Retry</button></p>}
    <dialog ref={paymentDialog} id="settlement-payment" style={{ margin: "auto" }} aria-labelledby="settlement-payment-title" aria-describedby="settlement-payment-description"
      onCancel={() => setShowPayment(false)} onClose={() => setShowPayment(false)}
      onClick={event => { if (event.target === event.currentTarget) {
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) setShowPayment(false);
      } }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-surface-container-low p-0 text-slate-100 shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm">
      {paymentOpen && invoice && <>
        <header className="flex items-start justify-between gap-4 border-b border-white/10 p-5 sm:p-6">
          <div><p className="text-xs font-semibold uppercase tracking-widest text-secondary">Profit-share settlement</p>
            <h3 id="settlement-payment-title" className="mt-2 text-xl font-bold">Payment details</h3>
            <p id="settlement-payment-description" className="mt-1 text-sm text-slate-400">Use these details to settle your outstanding fees.</p>
          </div>
          <button type="button" autoFocus onClick={() => setShowPayment(false)} aria-label="Close payment details" className="flex size-10 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-secondary"><MdClose size={22} aria-hidden="true" /></button>
        </header>
        <div className="space-y-5 p-5 sm:p-6">
          {!verified && <>
          <div className="rounded-xl border border-secondary/25 bg-secondary/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Exact amount we must receive</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="min-w-0 break-all text-3xl font-bold text-secondary">{invoice.amount} <span className="text-base">USDT</span></p>
              <CopyButton value={String(invoice.amount)} label="Settlement amount" />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">Adjust the amount you send so that, <strong className="text-slate-100">after all network and exchange withdrawal fees are deducted, we receive exactly {invoice.amount} USDT</strong>. If fees are deducted from your transfer amount, add those fees to the amount you send. Check the final recipient amount before confirming.</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="text-slate-400">Send only on this network</span><span className="rounded-md bg-white/5 px-3 py-1.5 font-semibold">{paymentSummary?.paymentInstructions?.network || "TRON (TRC-20)"}</span></div>
          <div className="space-y-2">
            <label htmlFor="settlement-wallet" className="text-xs font-medium text-slate-400">Platform receiving wallet</label>
            <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-surface-container-highest p-2 pl-3">
              <input id="settlement-wallet" readOnly value={destinationAddress} onFocus={event => event.target.select()} className="min-w-0 flex-1 bg-transparent py-1 font-mono text-sm text-slate-100 outline-none focus-visible:ring-2 focus-visible:ring-secondary" />
              <CopyButton value={destinationAddress} label="Wallet address" />
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="settlement-memo" className="text-xs font-medium text-slate-400">Payment memo <span className="font-normal">· include if your wallet supports it</span></label>
            <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-surface-container-highest p-2 pl-3">
              <input id="settlement-memo" readOnly value={invoice.memo} onFocus={event => event.target.select()} className="min-w-0 flex-1 bg-transparent py-1 font-mono text-sm text-slate-100 outline-none focus-visible:ring-2 focus-visible:ring-secondary" />
              <CopyButton value={invoice.memo} label="Payment memo" />
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">Payments with the invoice memo are checked automatically. If your wallet or exchange cannot include a memo, submit your transaction hash below. This invoice amount stays fixed; fees from trades closing later may require another settlement. Keep TRX in your wallet for gas when sending from a TRON wallet.</p>
          <div className="space-y-4 border-t border-white/10 pt-5">
            <h4 className="font-bold text-slate-100">Already paid? Verify your payment</h4>
            <p className="text-sm text-slate-400">Paste the TRON transaction hash for this {invoice.amount} USDT invoice. Once confirmed, the payment is linked to your settlement and appears in your history.</p>
            <form className="space-y-3" onSubmit={event => { event.preventDefault(); void verify(); }}>
              <label className="block space-y-1 text-xs text-slate-400"><span>Transaction hash</span><input required disabled={busy} pattern="(0[xX])?[a-fA-F0-9]{64}" maxLength={66} value={hash} onChange={event => setHash(event.target.value.trim())} className={input} placeholder="Paste your TRON transaction hash" /></label>
              <p className="text-xs text-slate-400">No wallet signature is needed. A valid payment without a memo is credited to the first account that successfully submits and claims its hash.</p>
              <button disabled={busy || !hash.trim()} className="w-full rounded-lg bg-secondary px-4 py-3 text-sm font-bold text-on-secondary disabled:opacity-50">{busy ? "Verifying..." : "Verify payment"}</button>
            </form>
          </div>
          </>}
          {verified && <div className="flex items-center gap-2 text-secondary"><MdCheck size={24} aria-hidden="true" /><h4 className="font-bold">Payment verified</h4></div>}
          {message && <p role="status" className={`rounded-lg border p-3 text-sm ${verified ? "border-secondary/25 bg-secondary/5 text-secondary" : "border-amber-400/25 bg-amber-400/5 text-amber-300"}`}>{message}</p>}
          <button type="button" onClick={() => setShowPayment(false)} className="w-full rounded-lg bg-secondary px-4 py-3 text-sm font-bold text-on-secondary">Done</button>
        </div>
      </>}
    </dialog>
    {required && !summary?.settlement && <p className="text-sm text-amber-300">Your settlement needs review. Please contact support before sending payment.</p>}
  </section>;
}
