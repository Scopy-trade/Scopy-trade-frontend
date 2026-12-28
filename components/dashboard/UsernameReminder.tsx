"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/AuthContext";

export default function UsernameReminder() {
  const { user } = useAuth();
  const pathname = usePathname();
  if (!user || user.username) return null;
  const profilePath = user.role === "ProTrader" ? "/dashboard/pro-trader/profile" : user.role === "GrowthSpecialist" ? "/dashboard/growth-specialist/profile" : "/dashboard/copy-trader/profile";
  if (pathname === profilePath) return null;

  return <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-secondary/25 bg-secondary/10 px-4 py-3 text-sm">
    <p>Add a username to your profile so other traders can recognize you.</p>
    <Link href={profilePath} className="font-bold text-secondary underline">Update your profile</Link>
  </div>;
}
