"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { adminApi } from "@/lib/api/client";

type Specialist = { _id: string; firstName: string; lastName: string; email: string; referralCode?: string; status: string; isVerified: boolean; createdAt: string; signupStats: { total: number; verified: number } };
type Result = { specialists: Specialist[]; summary: { specialists: number; signups: number; verifiedSignups: number }; page: number; pages: number; total: number };

export default function AdminGrowthSpecialistsPage() {
  const [result, setResult] = useState<Result | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteNotice, setInviteNotice] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setResult(await adminApi.get<Result>("/dashboard/growth-specialists", { params: { search, page, limit: 20 } })); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load Growth Specialists."); }
    finally { setLoading(false); }
  }, [page, search]);
  useEffect(() => { void load(); }, [load]);
  async function sendInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setInviteBusy(true); setInviteError(""); setInviteNotice("");
    try {
      const response = await adminApi.post<{ message: string }>("/dashboard/growth-specialists/invite", { email: inviteEmail.trim() });
      setInviteNotice(response.message); setInviteEmail(""); setInviteOpen(false);
    } catch (e) { setInviteError(e instanceof Error ? e.message : "Could not send the invitation."); }
    finally { setInviteBusy(false); }
  }
  return <div className="space-y-7"><header><p className="text-xs font-bold uppercase tracking-widest text-[#4edea3]">Acquisition</p><h1 className="mt-2 text-3xl font-black text-[#dae2fd]">Growth Specialists</h1><p className="mt-2 text-sm text-[#8f9098]">Track referral activity and signup progress across the team.</p></header>
    {inviteNotice && <p role="status" className="rounded-xl bg-[#4edea3]/10 p-4 text-sm text-[#4edea3]">{inviteNotice}</p>}
    <section className="grid gap-4 sm:grid-cols-3">{[["Specialists", result?.summary.specialists], ["Attributed signups", result?.summary.signups], ["Verified signups", result?.summary.verifiedSignups]].map(([label, value]) => <article key={String(label)} className="rounded-2xl border border-white/5 bg-[#131b2e] p-5"><p className="text-sm text-[#8f9098]">{label}</p><p className="mt-3 text-3xl font-black text-[#dae2fd]">{value ?? "—"}</p></article>)}</section>
    <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="text-xl font-bold text-[#dae2fd]">Specialist performance</h2><div className="flex w-full flex-wrap gap-3 sm:w-auto"><input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search name, email, or code" className="min-w-56 flex-1 rounded-xl border border-white/10 bg-[#131b2e] px-4 py-3 text-sm outline-none focus:border-[#4edea3]/50 sm:w-64" /><button onClick={() => { setInviteError(""); setInviteOpen(true); }} className="rounded-xl bg-[#4edea3] px-4 py-3 text-sm font-bold text-[#003824]">Invite Growth Specialist</button></div></div>
    {error && <p role="alert" className="text-sm text-[#ffb2b9]">{error} <button onClick={() => void load()} className="underline">Retry</button></p>}
    <div className="overflow-x-auto rounded-2xl border border-white/5 bg-[#131b2e]"><table className="w-full min-w-[900px] text-left text-sm"><thead className="text-[10px] uppercase tracking-widest text-[#8f9098]"><tr>{["Specialist", "Referral code", "All signups", "Verified", "Joined", "Account status"].map(x => <th key={x} className="px-5 py-4">{x}</th>)}</tr></thead><tbody>{result?.specialists.map(person => <tr key={person._id} className="border-t border-white/5 text-[#c5c6ce]"><td className="px-5 py-4"><p className="font-bold text-[#dae2fd]">{person.firstName} {person.lastName}</p><p className="mt-1 text-xs text-[#8f9098]">{person.email}</p></td><td className="px-5 py-4 font-mono text-xs text-[#4edea3]">{person.referralCode || "—"}</td><td className="px-5 py-4 font-bold text-[#dae2fd]">{person.signupStats.total}</td><td className="px-5 py-4">{person.signupStats.verified}</td><td className="px-5 py-4">{new Date(person.createdAt).toLocaleDateString()}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs capitalize ${person.status === "active" ? "bg-[#4edea3]/10 text-[#4edea3]" : "bg-amber-300/10 text-amber-300"}`}>{person.status}</span></td></tr>)}</tbody></table>{!loading && !result?.specialists.length && <p className="p-10 text-center text-sm text-[#8f9098]">No Growth Specialists found.</p>}{loading && <p className="p-8 text-center text-sm text-[#8f9098]">Loading specialists…</p>}</div>
    {result && <div className="flex items-center justify-between text-xs text-[#8f9098]"><span>Showing {result.specialists.length} of {result.total} specialists</span>{result.pages > 1 && <div className="flex items-center gap-3"><button disabled={page <= 1} onClick={() => setPage(value => value - 1)} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">Previous</button><span>{page} / {result.pages}</span><button disabled={page >= result.pages} onClick={() => setPage(value => value + 1)} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">Next</button></div>}</div>}
    {inviteOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4" onMouseDown={event => { if (event.target === event.currentTarget && !inviteBusy) setInviteOpen(false); }}><section role="dialog" aria-modal="true" aria-labelledby="growth-invite-title" className="w-full max-w-md rounded-2xl border border-white/10 bg-[#131b2e] p-6 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><h2 id="growth-invite-title" className="text-xl font-bold text-[#dae2fd]">Invite a Growth Specialist</h2><p className="mt-2 text-sm leading-relaxed text-[#8f9098]">We’ll email a secure link to complete their profile and set a password. The link expires after 48 hours.</p></div><button type="button" aria-label="Close invitation modal" onClick={() => setInviteOpen(false)} disabled={inviteBusy} className="rounded-lg px-2 text-xl text-[#8f9098] hover:bg-white/5 disabled:opacity-40">×</button></div><form onSubmit={event => void sendInvite(event)} className="mt-6 space-y-4"><label htmlFor="growth-invite-email" className="block text-sm font-semibold text-[#dae2fd]">Email address<input id="growth-invite-email" type="email" required autoComplete="email" value={inviteEmail} onChange={event => setInviteEmail(event.target.value)} disabled={inviteBusy} placeholder="specialist@example.com" className="mt-2 w-full rounded-xl border border-white/10 bg-[#0b1326] px-4 py-3 text-sm outline-none focus:border-[#4edea3]/50" /></label>{inviteError && <p role="alert" className="text-sm text-[#ffb2b9]">{inviteError}</p>}<div className="flex justify-end gap-3"><button type="button" onClick={() => setInviteOpen(false)} disabled={inviteBusy} className="rounded-xl border border-white/10 px-4 py-3 text-sm font-bold text-[#c5c6ce]">Cancel</button><button type="submit" disabled={inviteBusy || !inviteEmail.trim()} className="rounded-xl bg-[#4edea3] px-4 py-3 text-sm font-bold text-[#003824] disabled:opacity-50">{inviteBusy ? "Sending…" : "Send invite link"}</button></div></form></section></div>}
  </div>;
}
