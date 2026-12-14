// HatBodol — login 2FA UI gate (14 Dec 2026).
// Rendered in the root layout. A signed-in user with TOTP
// enrolled who has not passed this login session's challenge is
// sent to /totp-challenge from any page (except the challenge,
// login and setup screens themselves). The API gate in
// src/proxy.ts is the real enforcement; this only routes the UI.

"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";

const EXEMPT = ["/totp-challenge", "/totp-setup", "/login"];

export default function LoginTotpGate() {
  const pathname = usePathname();
  const router = useRouter();
  const { status } = useSession();
  const verifiedRef = useRef(false);

  useEffect(() => {
    if (status !== "authenticated" || verifiedRef.current) return;
    if (EXEMPT.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
      return;
    }
    let cancelled = false;
    fetch("/api/auth/totp/status")
      .then((res) => {
        if (!res.ok) throw new Error("status failed");
        return res.json() as Promise<{
          needsLoginChallenge?: boolean;
          needsSetup?: boolean;
        }>;
      })
      .then((d) => {
        if (cancelled) return;
        if (d.needsLoginChallenge) {
          router.push(
            `/totp-challenge?next=${encodeURIComponent(pathname)}`,
          );
        } else {
          verifiedRef.current = true;
        }
      })
      .catch(() => {
        // Fail open in the UI; APIs stay gated server-side.
      });
    return () => {
      cancelled = true;
    };
  }, [status, pathname, router]);

  return null;
}
