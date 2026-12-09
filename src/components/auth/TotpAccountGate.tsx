// HatBodol — TOTP gate for user account pages (Batch 2 Step 2).
// Rendered inside SiteShell. When TOTP is REQUIRED for users, a
// signed-in user who has not set it up yet is sent to the setup
// screen before they can use their account pages (/profile,
// /settings, /my-listings, /proposals, /post, /notifications).
// Admins are excluded here (AdminShell gates /admin instead), and
// optional users are never redirected (they get the setup prompt
// with Skip once, right after login, in onboarding).

"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "next-auth/react";

const ACCOUNT_PATHS = [
  "/profile",
  "/settings",
  "/my-listings",
  "/proposals",
  "/post",
  "/notifications",
];

export default function TotpAccountGate() {
  const pathname = usePathname();
  const router = useRouter();
  const { status } = useSession();
  const isAccountPage = ACCOUNT_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  useEffect(() => {
    if (!isAccountPage || status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/auth/totp/status")
      .then((res) => {
        if (!res.ok) throw new Error("status failed");
        return res.json() as Promise<{
          isAdmin?: boolean;
          needsSetup?: boolean;
        }>;
      })
      .then((d) => {
        if (cancelled) return;
        if (!d.isAdmin && d.needsSetup) {
          router.push(`/totp-setup?next=${encodeURIComponent(pathname)}`);
        }
      })
      .catch(() => {
        // Fail open: the account page itself still works.
      });
    return () => {
      cancelled = true;
    };
  }, [isAccountPage, status, router, pathname]);

  return null;
}
