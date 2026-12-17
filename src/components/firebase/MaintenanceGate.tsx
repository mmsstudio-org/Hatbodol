"use client";

// HatBadal - Remote Config maintenance gate.
// Public visitors see a clean maintenance screen when
// maintenance_enabled is true in Firebase Remote Config.
// Logged-in Admin / Super Admin always bypass and see the site
// normally with a small banner, so admin is never locked out.
// The login page stays reachable so admin can sign in. Any
// Remote Config failure fails open and the site stays normal.

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import BrandLogo from "@/components/site/BrandLogo";
import { Icon } from "@/components/ui";
import {
  fetchMaintenanceState,
  MAINTENANCE_DEFAULTS,
  type MaintenanceState,
} from "@/lib/remote-config";
import { initPerformanceMonitoring } from "@/lib/performance";

export default function MaintenanceGate({
  lang,
  children,
}: {
  lang: string;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "/";
  const { data: session, status } = useSession();
  const [maintenance, setMaintenance] =
    useState<MaintenanceState>(MAINTENANCE_DEFAULTS);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      void fetchMaintenanceState().then((state) => {
        if (!cancelled) setMaintenance(state);
      });
    };
    load();
    void initPerformanceMonitoring();
    const timer = window.setInterval(load, 5 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [pathname]);

  if (!maintenance.enabled) return <>{children}</>;

  const role = (session?.user as { role?: string } | undefined)?.role;
  const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN";
  const bn = lang !== "en";
  const message = bn ? maintenance.messageBn : maintenance.messageEn;

  if (isAdmin) {
    return (
      <>
        <div className="bg-warn-s border-b border-warn-b text-warn">
          <div className="container py-2 flex items-center gap-2 text-[13px] font-medium">
            <Icon n="Info" s={15} c="shrink-0" />
            <span>
              {bn
                ? "মেইনটেন্যান্স মোড চালু আছে। সাধারণ ভিজিটররা মেইনটেন্যান্স পাতা দেখছেন, আপনি Admin হিসেবে সাইট স্বাভাবিকভাবে দেখছেন।"
                : "Maintenance mode is on. Public visitors see the maintenance screen. You are viewing the site normally as an admin."}
              {maintenance.until ? ` ${maintenance.until}` : ""}
            </span>
          </div>
        </div>
        {children}
      </>
    );
  }

  // Login stays reachable so an admin can sign in and bypass.
  // While the session is still loading on an admin route, do not
  // flash the maintenance screen at a signed-in admin.
  if (
    pathname === "/login" ||
    (status === "loading" && pathname.startsWith("/admin"))
  ) {
    return <>{children}</>;
  }

  return (
    <main className="min-h-screen bg-bg text-ink grid place-items-center px-4 py-10">
      <div className="container grid justify-items-center text-center gap-4">
        <BrandLogo size={52} href={null} />
        <span className="w-14 h-14 rounded-full bg-accent-s text-accent grid place-items-center">
          <Icon n="Clock" s={26} />
        </span>
        <h1 className="font-serif font-bold text-[26px] md:text-[32px] leading-tight">
          {bn ? "সাময়িকভাবে বন্ধ আছে" : "Temporarily unavailable"}
        </h1>
        <p className="text-[15px] md:text-[16px] text-muted leading-relaxed">
          {message}
        </p>
        {maintenance.until && (
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-[14px] font-medium">
            <Icon n="CalendarClock" s={16} c="text-accent" />
            {maintenance.until}
          </p>
        )}
        <Link
          href="/login"
          className="inline-flex items-center gap-2 h-11 px-5 rounded-[6px] bg-accent text-accent-c font-semibold"
        >
          <Icon n="Lock" s={16} />
          {bn ? "Admin লগইন" : "Admin sign in"}
        </Link>
      </div>
    </main>
  );
}
