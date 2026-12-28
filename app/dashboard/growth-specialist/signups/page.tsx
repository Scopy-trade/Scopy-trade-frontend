"use client";

import { useEffect, useState } from "react";
import { userApi } from "@/lib/api/client";

type Signup = { _id: string; firstName: string; lastName: string; username?: string; role: string; status: string; isVerified: boolean; createdAt: string };
type Response = { signups: Signup[]; total: number; page: number; pages: number };

export default function GrowthSignupsPage() {
  const [data, setData] = useState<Response | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");
  useEffect(() => { userApi.get<Response>("/growth-specialist/dashboard/signups", { params: { page, limit: 20 } }).then(setData).catch(e => setError(e instanceof Error ? e.message : "Could not load signups.")); }, [page]);
  return <div className="mx-auto max-w-6xl space-y-6"><header><h1 className="text-3xl font-black">Referred signups</h1><p className="mt-2 text-sm text-slate-400">Accounts registered through your Growth Specialist link.</p></header>
    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-surface-container-low"><table className="w-full min-w-[700px] text-left text-sm"><thead className="text-xs uppercase tracking-wider text-slate-400"><tr>{["Member", "Account type", "Signup date", "Verification", "Status"].map(label => <th key={label} className="px-5 py-4">{label}</th>)}</tr></thead><tbody>{data?.signups.map(signup => <tr key={signup._id} className="border-t border-white/5"><td className="px-5 py-4"><p className="font-bold">{signup.firstName} {signup.lastName}</p><p className="mt-1 text-xs text-slate-500">{signup.username ? `@${signup.username}` : "Member"}</p></td><td className="px-5 py-4">{signup.role === "ProTrader" ? "Pro Trader" : signup.role === "GrowthSpecialist" ? "Growth Specialist" : "Copy Trader"}</td><td className="px-5 py-4 text-slate-300">{new Date(signup.createdAt).toLocaleDateString()}</td><td className="px-5 py-4">{signup.isVerified ? <span className="text-secondary">Verified</span> : <span className="text-amber-300">Pending</span>}</td><td className="px-5 py-4 capitalize">{signup.status}</td></tr>)}</tbody></table>{data && !data.signups.length && <p className="p-8 text-center text-sm text-slate-400">Your referred signups will appear here.</p>}</div>
    {data && <div className="flex items-center justify-between text-sm text-slate-500"><span>{data.total} total signups</span>{data.pages > 1 && <div className="flex items-center gap-3"><button disabled={page <= 1} onClick={() => setPage(value => value - 1)} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">Previous</button><span>{page} / {data.pages}</span><button disabled={page >= data.pages} onClick={() => setPage(value => value + 1)} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">Next</button></div>}</div>}
  </div>;
}
