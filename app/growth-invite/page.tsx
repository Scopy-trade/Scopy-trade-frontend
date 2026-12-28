"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { userApi } from "@/lib/api/client";
import BrandLogo from "@/components/brand/BrandLogo";
import { RiEyeCloseLine, RiEyeLine } from "react-icons/ri";

export default function GrowthInvitePage() {
  const [token, setToken] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);

  useEffect(() => { setToken(new URLSearchParams(window.location.search).get("token") || ""); }, []);

  async function finishSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      await userApi.post("/auth/complete-growth-invite", { token, firstName, lastName, username, password, confirmPassword });
      setComplete(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not complete account setup."); }
    finally { setBusy(false); }
  }

  const inputClass = "mt-2 w-full rounded-xl border border-white/10 bg-[#101a2e] px-4 py-3 text-sm outline-none focus:border-[#4edea3]/50 disabled:opacity-50";
  return <main className="flex min-h-screen items-center justify-center bg-[#0b1326] px-4 py-10 text-slate-100"><section className="w-full max-w-xl rounded-3xl border border-white/10 bg-[#131b2e] p-6 shadow-2xl sm:p-9"><BrandLogo className="mb-7 h-10 w-36" /><p className="text-xs font-bold uppercase tracking-widest text-[#4edea3]">Growth Specialist invitation</p>
    {complete ? <div className="mt-5"><h1 className="text-3xl font-black">Your account is ready</h1><p className="mt-3 text-sm leading-relaxed text-slate-400">You can now sign in and open your Growth Specialist dashboard.</p><Link href="/login" className="mt-6 inline-block rounded-xl bg-[#4edea3] px-5 py-3 text-sm font-bold text-[#003824]">Sign in</Link></div> : <><h1 className="mt-3 text-3xl font-black">Complete your account</h1><p className="mt-2 text-sm leading-relaxed text-slate-400">Add your profile details and create a password to activate your account.</p>
      {!token && <p role="alert" className="mt-5 rounded-xl bg-red-500/10 p-4 text-sm text-red-300">This invitation link is missing or invalid. Ask an admin to send you another invitation.</p>}
      <form onSubmit={event => void finishSetup(event)} className="mt-6 space-y-4"><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">First name<input required maxLength={80} autoComplete="given-name" value={firstName} onChange={event => setFirstName(event.target.value)} disabled={busy || !token} className={inputClass} /></label><label className="text-sm font-semibold">Last name<input required maxLength={80} autoComplete="family-name" value={lastName} onChange={event => setLastName(event.target.value)} disabled={busy || !token} className={inputClass} /></label></div>
        <label className="block text-sm font-semibold">Username<p className="mt-1 text-xs font-normal text-slate-400">3 to 30 letters, numbers, or underscores.</p><input required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]{3,30}" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={event => setUsername(event.target.value)} disabled={busy || !token} className={inputClass} /></label>
        <label className="block text-sm font-semibold">Password<p className="mt-1 text-xs font-normal text-slate-400">At least 8 characters, including uppercase, number, and symbol.</p><span className="relative block"><input required minLength={8} type={showPassword ? "text" : "password"} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} disabled={busy || !token} className={`${inputClass} pr-12`} /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)} disabled={busy || !token} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-[#4edea3] disabled:opacity-50">{showPassword ? <RiEyeCloseLine /> : <RiEyeLine />}</button></span></label>
        <label className="block text-sm font-semibold">Confirm password<span className="relative block"><input required minLength={8} type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} disabled={busy || !token} className={`${inputClass} pr-12`} /><button type="button" aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"} aria-pressed={showConfirmPassword} onClick={() => setShowConfirmPassword(value => !value)} disabled={busy || !token} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-[#4edea3] disabled:opacity-50">{showConfirmPassword ? <RiEyeCloseLine /> : <RiEyeLine />}</button></span></label>
        {error && <p role="alert" className="rounded-xl bg-red-500/10 p-4 text-sm text-red-300">{error}</p>}<button type="submit" disabled={busy || !token} className="w-full rounded-xl bg-[#4edea3] px-5 py-3 font-bold text-[#003824] disabled:opacity-50">{busy ? "Setting up account…" : "Complete account setup"}</button>
      </form></>}
  </section></main>;
}
