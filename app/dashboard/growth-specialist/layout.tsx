"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MdDashboard, MdGroup, MdSettings, MdLogout, MdMenu, MdClose } from "react-icons/md";
import { GoSidebarCollapse, GoSidebarExpand } from "react-icons/go";
import { AuthProvider, useAuth } from "@/components/auth/AuthContext";
import BrandLogo from "@/components/brand/BrandLogo";

const items = [
  { label: "Overview", href: "/dashboard/growth-specialist", icon: MdDashboard },
  { label: "My referrals", href: "/dashboard/growth-specialist/signups", icon: MdGroup },
];

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) { if (event.key === "Escape") setOpen(false); }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  return <div className="min-h-screen bg-[#0b1326] text-slate-100">
    {open && <button aria-label="Close navigation" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden" />}
    <aside ref={sidebarRef} className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/5 bg-[#131b2e] px-3 py-6 shadow-2xl shadow-black/40 transition-all duration-300 md:translate-x-0 ${collapsed ? "md:w-20" : "md:w-64"} ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className={`mb-10 flex items-center justify-between px-3 ${collapsed ? "md:justify-center" : ""}`}><Link href="/dashboard/growth-specialist" className="block">{collapsed ? <BrandLogo compact className="h-9 w-9 rounded-lg" priority /> : <><BrandLogo className="h-12 w-40" priority /><p className="ml-1 mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8f9098]">Growth Specialist</p></>}</Link><button aria-label="Close navigation" onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 md:hidden"><MdClose size={20} /></button></div>
      <nav className="flex-1 space-y-1">{items.map(item => { const active = item.href === "/dashboard/growth-specialist" ? pathname === item.href : pathname.startsWith(item.href); return <Link key={item.href} href={item.href} onClick={() => setOpen(false)} title={collapsed ? item.label : undefined} className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${collapsed ? "md:justify-center md:px-2" : ""} ${active ? "bg-[#0b1326] text-[#4edea3] shadow-inner" : "text-slate-400 hover:bg-white/5 hover:text-slate-100"}`}><item.icon className={`shrink-0 text-xl ${active ? "text-[#4edea3]" : "group-hover:text-slate-100"}`} />{!collapsed && <span>{item.label}</span>}</Link>; })}</nav>
      <div className="space-y-2 border-t border-white/5 pt-4"><Link href="/dashboard/growth-specialist/profile" title={collapsed ? "Edit profile" : undefined} className={`flex items-center gap-3 rounded-xl bg-[#4edea3] px-4 py-3 text-sm font-bold text-[#003824] shadow-lg shadow-[#4edea3]/10 ${collapsed ? "md:justify-center md:px-2" : ""}`}><MdSettings className="shrink-0 text-xl" />{!collapsed && "Edit profile"}</Link><button onClick={() => void logout()} title={collapsed ? "Sign out" : undefined} className={`flex w-full items-center gap-3 rounded-xl border border-white/5 bg-[#0b1326] px-4 py-3 text-sm font-bold text-slate-300 hover:text-[#ffb4ab] ${collapsed ? "md:justify-center md:px-2" : ""}`}><MdLogout className="shrink-0 text-xl" />{!collapsed && "Sign out"}</button></div>
      <button aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed(value => !value)} className="absolute right-0 top-12 hidden h-10 w-10 translate-x-1/2 items-center justify-center rounded-full border-2 border-white/5 bg-[#171f33] text-slate-400 hover:text-[#4edea3] md:flex">{collapsed ? <GoSidebarExpand size={20} /> : <GoSidebarCollapse size={20} />}</button>
    </aside>
    <main className={`min-h-screen transition-[margin] duration-300 ${collapsed ? "md:ml-20" : "md:ml-64"}`}><header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/5 bg-[#0b1326]/90 px-4 backdrop-blur-xl md:hidden"><button aria-label="Open navigation" onClick={() => setOpen(true)} className="rounded-xl border border-white/10 p-2 text-slate-300"><MdMenu size={21} /></button><span className="text-xs font-bold uppercase tracking-widest text-[#8f9098]">Growth dashboard</span><span className="h-9 w-9" /></header><div className="p-4 sm:p-6 lg:p-9">{children}</div></main>
  </div>;
}

export default function GrowthSpecialistLayout({ children }: { children: React.ReactNode }) { return <AuthProvider requiredRole="GrowthSpecialist"><Shell>{children}</Shell></AuthProvider>; }
