// HatBodol — TOTP challenge page (login code entry).
// An admin with TOTP lands here at each login before /admin. The
// same TotpChallenge component is reused by Step 3's sensitive
// action modal. After a correct code the user goes to ?next=
// (default /admin for admins, /onboarding for everyone else).

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon } from "@/components/ui";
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
        }>;
      })
      .then((d) => {
        if (cancelled) return;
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
      <div className="fixed inset-0 z-50 grid place-items-center p-4">
        <div aria-hidden className="absolute inset-0 bg-ink/45" />
        <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 w-full sm:w-[440px]">
          <p className="text-[14px] text-muted">
            {x("লোড হচ্ছে…", "Loading…")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div aria-hidden className="absolute inset-0 bg-ink/45" />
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
            onClick={() => router.push("/listings")}
          >
            {x("পরে করব, মার্কেটপ্লেসে যান", "Later, go to the marketplace")}
          </Btn>
        </div>
      </div>
    </div>
  );
}
