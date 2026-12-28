"use client";

import { useState, type FormEvent } from "react";
import { getAccountInitials, useAuth } from "@/components/auth/AuthContext";
import { authAPI } from "@/lib/api/client";

const inputClass = "mt-2 w-full rounded-xl border border-white/10 bg-surface-container px-3 py-2";

export default function ProfileDetails() {
  const { user, refreshAccount } = useAuth();
  const [username, setUsername] = useState(user?.username ?? "");
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  if (!user) return null;

  const normalizedUsername = username.trim().toLowerCase();
  const updates = {
    ...(normalizedUsername !== (user.username ?? "") ? { username: normalizedUsername } : {}),
    ...(firstName.trim() !== (user.firstName ?? "") ? { firstName: firstName.trim() } : {}),
    ...(lastName.trim() !== (user.lastName ?? "") ? { lastName: lastName.trim() } : {}),
  };

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await authAPI.updateProfile(updates);
      await refreshAccount();
      setUsername(normalizedUsername);
      setFirstName(firstName.trim());
      setLastName(lastName.trim());
      setSaved(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  }

  return <div className="rounded-2xl border border-white/10 bg-surface-container-low p-6">
    <div className="mb-6 flex items-center gap-4">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary/10 text-xl font-bold text-secondary">{getAccountInitials(user)}</div>
      <div>
        <h2 className="text-xl font-bold">{[user.firstName, user.lastName].filter(Boolean).join(" ") || "Account details"}</h2>
        <p className="text-sm text-slate-400">{user.role === "ProTrader" ? "Pro trader" : user.role === "GrowthSpecialist" ? "Growth Specialist" : "Copy trader"}</p>
      </div>
    </div>
    <form onSubmit={save} onChange={() => { setSaved(false); setError(""); }} className="mb-6 space-y-4 border-b border-white/10 pb-6">
      <div>
        <label htmlFor="profile-username" className="block text-sm font-bold">Username</label>
        <p id="profile-username-help" className="mt-1 text-sm text-slate-400">Other traders see this name. Use 3 to 30 letters, numbers, or underscores.</p>
        <input id="profile-username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}
          required={!!user.username} minLength={3} maxLength={30} pattern="[A-Za-z0-9_]{3,30}" aria-describedby="profile-username-help"
          className={inputClass} value={username} onChange={event => setUsername(event.target.value)} disabled={saving} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold">
          First name
          <input name="firstName" autoComplete="given-name" className={inputClass} required={!!user.firstName}
            value={firstName} onChange={event => setFirstName(event.target.value)} disabled={saving} />
        </label>
        <label className="text-sm font-bold">
          Last name
          <input name="lastName" autoComplete="family-name" className={inputClass} required={!!user.lastName}
            value={lastName} onChange={event => setLastName(event.target.value)} disabled={saving} />
        </label>
      </div>
      <button type="submit" disabled={saving || !Object.keys(updates).length}
        className="rounded-xl bg-secondary px-4 py-2 text-sm font-bold text-on-secondary disabled:opacity-50">
        {saving ? "Saving…" : "Save profile"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-300">{error}</p>}
      {saved && <p role="status" className="mt-2 text-sm text-secondary">Profile saved.</p>}
    </form>
    <dl className="grid gap-6 sm:grid-cols-2">
      {[["Email address", user.email], ["Trader ID", user.traderID]].map(([label, value]) =>
        <div key={label}><dt className="text-xs text-slate-400">{label}</dt><dd className="mt-2 break-all text-sm">{value || "—"}</dd></div>)}
    </dl>
  </div>;
}
