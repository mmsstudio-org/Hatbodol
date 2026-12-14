// HatBodol — TOTP challenge page (login code entry, 14 Dec 2026).
// Every enrolled user lands here after Google login and cannot
// use the site until a TOTP or backup code passes; there is no
// skip. Logout is the only way out without a code. After a
// correct code the user goes to ?next= (default /admin for
// admins, /onboarding for everyone else).

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon, SkeletonAuthCard } from "@/components/ui";
import TotpChallenge from "@/components/auth/TotpChallenge";

/** Only same-site paths are accepted as ?next= (no open redirect). */
function safeNext(raw: string | null, fallback: string): string {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return fallback;
}

export default function TotpChallengeClient() {
  const x = useT2();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const rawNext = searchParams.get("next");
  const [next, setNext] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/auth/totp/status")
      .then((res) => {
        if (!res.ok) throw new Error("status failed");
        return res.json() as Promise<{
          totpEnabled?: boolean;
          isAdmin?: boolean;
          needsLoginChallenge?: boolean;
        }>;
      })
      .then((d) => {
        if (cancelled) return;
        if (d.totpEnabled && !d.needsLoginChallenge) {
          router.push(
            safeNext(rawNext, d.isAdmin ? "/admin" : "/onboarding"),
          );
          return;
        }
        if (!d.totpEnabled) {
          router.push(
            `/totp-setup?next=${encodeURIComponent(
              rawNext ?? "/onboarding",
            )}`,
          );
          return;
        }
        setNext(
          safeNext(
            rawNext,
            d.isAdmin ? "/admin" : "/onboarding",
          ),
        );
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setNext(safeNext(rawNext, "/onboarding"));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status, router, rawNext]);

  if (status === "loading" || loading || !next) {
    return (
      <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
        <div aria-hidden className="absolute inset-0 bg-black/50" />
        <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 w-full sm:w-[440px]">
<SkeletonAuthCard otp label={x("যাচাই লোড হচ্ছে", "Loading verification")} />
        </div>
      </div>
    );
  }

  return (
    <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
      <div aria-hidden className="absolute inset-0 bg-black/50" />
      <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-5 w-full sm:w-[440px] max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <span className="w-11 h-11 rounded-full bg-accent-s grid place-items-center text-accent">
          <Icon n="ShieldCheck" s={22} />
        </span>
        <TotpChallenge onSuccess={() => router.push(next)} />
        <p className="flex items-start gap-1.5 text-[13px] text-muted">
          <Icon n="Smartphone" s={14} c="shrink-0 mt-0.5" />
          {x(
            "কোড না পেলে Authenticator অ্যাপে HatBodol অ্যাকাউন্টটি ঠিক আছে কি না দেখুন।",
            "If you cannot find the code, check the HatBodol account in your Authenticator app.",
          )}
        </p>
        <div>
          <Btn
            v="ghost"
            size="sm"
            icon="LogOut"
            onClick={() => void signOut({ callbackUrl: "/login" })}
          >
            {x("লগআউট করুন", "Log out")}
          </Btn>
        </div>
      </div>
    </div>
  );
}
