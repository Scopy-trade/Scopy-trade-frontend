"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AuthProvider, useAuth } from "@/components/auth/AuthContext";

const items = [
  ["Overview", "/dashboard/growth-specialist"],
  ["My signups", "/dashboard/growth-specialist/signups"],
  ["Edit profile", "/dashboard/growth-specialist/profile"],
];

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { logout } = useAuth();
  return <div className="min-h-screen bg-[#0b1326] text-slate-100 md:flex">
    <aside className="border-b border-white/10 bg-[#131b2e] p-5 md:min-h-screen md:w-64 md:border-b-0 md:border-r">
      <Link href="/dashboard/growth-specialist" className="text-lg font-black text-secondary">SCopyTrade</Link>
      <p className="mb-6 mt-1 text-xs uppercase tracking-widest text-slate-400">Growth Specialist</p>
      <nav className="flex gap-2 md:flex-col">{items.map(([label, href]) => <Link key={href} href={href} className={`rounded-xl px-4 py-3 text-sm ${pathname === href ? "bg-secondary/10 font-bold text-secondary" : "text-slate-300 hover:bg-white/5"}`}>{label}</Link>)}</nav>
      <button onClick={() => void logout()} className="mt-5 rounded-xl px-4 py-3 text-sm text-slate-400 hover:bg-white/5">Sign out</button>
    </aside>
    <main className="min-w-0 flex-1 p-5 md:p-9">{children}</main>
  </div>;
}

export default function GrowthSpecialistLayout({ children }: { children: React.ReactNode }) {
  return <AuthProvider requiredRole="GrowthSpecialist"><Shell>{children}</Shell></AuthProvider>;
}
