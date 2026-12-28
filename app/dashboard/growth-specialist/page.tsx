"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { userApi } from "@/lib/api/client";

type Overview = { referralCode: string; totalSignups: number; verifiedSignups: number; recentSignups: number };

export default function GrowthSpecialistOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => { userApi.get<Overview>("/growth-specialist/dashboard/overview").then(setData).catch(e => setError(e instanceof Error ? e.message : "Could not load your overview.")); }, []);
  const referralLink = data ? `${typeof window === "undefined" ? "" : window.location.origin}/register?ref=${encodeURIComponent(data.referralCode)}` : "";
  async function copyLink() { if (!referralLink) return; await navigator.clipboard.writeText(referralLink); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
  return <div className="mx-auto max-w-6xl space-y-7">
    <header><p className="text-sm font-semibold uppercase tracking-widest text-secondary">Growth dashboard</p><h1 className="mt-2 text-3xl font-black">Your community, growing</h1><p className="mt-2 text-sm text-slate-400">Share your referral link and follow the people who join through it.</p></header>
    {error && <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-300">{error}</p>}
    <section className="rounded-2xl border border-secondary/20 bg-gradient-to-br from-secondary/10 to-surface-container-low p-6 md:p-8"><div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between"><div><h2 className="text-lg font-bold">Your referral link</h2><p className="mt-1 text-sm text-slate-400">Anyone who registers through this link is attributed to your account.</p><p className="mt-4 break-all rounded-xl bg-black/20 px-4 py-3 font-mono text-sm text-secondary">{referralLink || "Loading referral link…"}</p></div><button onClick={() => void copyLink()} disabled={!data} className="shrink-0 rounded-xl bg-secondary px-5 py-3 font-bold text-on-secondary disabled:opacity-50">{copied ? "Copied" : "Copy link"}</button></div></section>
    <section className="grid gap-4 sm:grid-cols-3">{[["Total signups", data?.totalSignups], ["Verified accounts", data?.verifiedSignups], ["Signups in 30 days", data?.recentSignups]].map(([label, value]) => <article key={String(label)} className="rounded-2xl border border-white/10 bg-surface-container-low p-6"><p className="text-sm text-slate-400">{label}</p><p className="mt-3 text-3xl font-black">{value ?? "—"}</p></article>)}</section>
    <Link href="/dashboard/growth-specialist/signups" className="inline-flex rounded-xl border border-white/10 px-5 py-3 text-sm font-bold hover:border-secondary/40">View referred signups →</Link>
  </div>;
}
