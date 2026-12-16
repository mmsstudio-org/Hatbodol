"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import { useT, useT2 } from "@/lib/i18n";
import { Icon } from "@/components/ui";
import BrandLogo from "@/components/site/BrandLogo";
import GoogleButton from "./GoogleButton";
import { PENDING_AUTH_KEY } from "@/components/analytics/AnalyticsTracker";
import { onboardingHref } from "@/lib/safe-next";

/** NextAuth error codes (?error=...) mapped to plain Bangla / English. */
function errorMessage(code: string, x: (bn: string, en: string) => string) {
  switch (code) {
    case "OAuthAccountNotLinked":
      return x(
        "এই ইমেইল অন্য মাধ্যমে লগইন করা আছে। আগের মাধ্যমেই লগইন করুন।",
        "This email is already linked to another sign-in method. Use that method instead.",
      );
    case "AccessDenied":
      return x(
        "লগইন বাতিল হয়েছে। আবার চেষ্টা করুন।",
        "Sign-in was cancelled. Please try again.",
      );
    case "Configuration":
      return x(
        "সার্ভারে Google লগইন সেটআপে সমস্যা আছে। পরে আবার চেষ্টা করুন।",
        "Google sign-in is misconfigured on the server. Please try again later.",
      );
    default:
      return x(
        "Google লগইন করা যায়নি। আবার চেষ্টা করুন।",
        "Google sign-in failed. Please try again.",
      );
  }
}

export default function LoginClient() {
  const t = useT();
  const x = useT2();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  // Guest states on auth-required pages link here with
  // ?next=<page>. Carry it through sign-in, TOTP and onboarding
  // so the user lands back on that page. onboardingHref only
  // accepts a safe same-site destination (no open redirect, no
  // loop back into the auth screens).
  const afterLogin = onboardingHref(searchParams.get("next"));

  // Already signed in users are routed by TOTP state, then onboarding.
  // Admins without TOTP go straight to setup (mandatory); enrolled
  // users who have not passed this login's challenge go to the
  // challenge; everyone else goes to onboarding. A failed status
  // check never blocks login (the API gate still applies).
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/auth/totp/status")
      .then((res) => {
        if (!res.ok) throw new Error("status failed");
        return res.json() as Promise<{
          isAdmin?: boolean;
          needsSetup?: boolean;
          needsLoginChallenge?: boolean;
        }>;
      })
      .then((d) => {
        if (cancelled) return;
        if (d.needsSetup) {
          router.push(`/totp-setup?next=${encodeURIComponent(afterLogin)}`);
        } else if (d.needsLoginChallenge) {
          router.push(
            `/totp-challenge?next=${encodeURIComponent(afterLogin)}`,
          );
        } else {
          router.push(afterLogin);
        }
      })
      .catch(() => {
        if (!cancelled) router.push(afterLogin);
      });
    return () => {
      cancelled = true;
    };
  }, [status, router, afterLogin]);

  // NextAuth redirects back here with ?error=... when sign-in fails.
  // Derived during render, not set in an effect.
  const urlError = searchParams.get("error");
  const shownError =
    authError ?? (urlError ? errorMessage(urlError, x) : null);

  const benefits: [string, string][] = [
    ["কাছের এলাকায় বই কেনাবেচা", "Buy and sell books in nearby areas"],
    ["অগ্রিম পেমেন্ট ছাড়া নিরাপদ লেনদেন", "Safe dealing without advance payment"],
    ["SSC থেকে বিশ্ববিদ্যালয়, সব শ্রেণি", "All sections, from SSC to university"],
  ];

  const signInWithGoogle = async () => {
    if (!agreed) {
      setErr(true);
      return;
    }
    setLoading(true);
    setAuthError(null);
    try {
      window.localStorage.setItem(PENDING_AUTH_KEY, String(Date.now()));
    } catch {
      /* analytics marker only */
    }
    // Real Google sign-in, without the default full-page redirect.
    // With redirect:true the awaited promise resolves right after
    // navigation is kicked off, so an unconditional error after the
    // await painted "sign-in failed" whenever navigation was slow,
    // even though sign-in was proceeding fine. With redirect:false
    // we get a real result: an error to show, or a URL to go to.
    const res = await signIn("google", {
      callbackUrl: afterLogin,
      redirect: false,
    });
    setLoading(false);
    if (res?.error) {
      try {
        window.localStorage.removeItem(PENDING_AUTH_KEY);
      } catch {
        /* ignore */
      }
      setAuthError(errorMessage(res.error, x));
      return;
    }
    if (res?.url) {
      router.push(res.url);
      return;
    }
    setAuthError(
      x(
        "Google লগইন করা যায়নি। আবার চেষ্টা করুন।",
        "Google sign-in failed. Please try again.",
      ),
    );
  };

  return (
    <div className="min-h-screen bg-bg">
      <div className="container pt-8 pb-6 md:pt-12 md:pb-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[14px] text-muted hover:text-accent"
        >
          <Icon n="ArrowLeft" s={16} />
          {x("হোমে ফিরুন", "Back to home")}
        </Link>

        <div className="mt-6 md:mt-10 grid gap-8 lg:grid-cols-2 lg:items-center">
          {/* Brand panel */}
          <div className="hidden lg:grid gap-5 content-start">
            <BrandLogo size={64} href={null} />
            <h1 className="font-serif font-bold text-[34px] leading-tight">
              {x("হাতবদল-এ স্বাগতম", "Welcome to HatBodol")}
            </h1>
            <p className="text-[15px] text-muted max-w-md">
              {x(
                "ছাত্রছাত্রীদের পুরনো বই কেনাবেচা ও টিউটর খোঁজার বোর্ড। অগ্রিম নয়, সামনে দেখে, নগদে।",
                "A Bangladesh-based board for students to trade used books and find tutors. No advance, inspect and pay cash.",
              )}
            </p>
            <ul className="grid gap-3">
              {benefits.map(([bn, en]) => (
                <li key={en} className="flex items-start gap-2 text-[14px]">
                  <Icon n="CircleCheck" s={18} c="text-accent shrink-0 mt-0.5" />
                  {x(bn, en)}
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-2 rounded-lg bg-accent-s p-3 text-[13px] w-fit">
              <Icon n="ShieldCheck" s={16} c="text-accent" />
              {x("কোনো অগ্রিম পেমেন্ট নেই", "No advance payment")}
            </div>
          </div>

          {/* Auth card */}
          <div className="w-full bg-surface border border-line rounded-2xl shadow-sm p-6 md:p-8 grid gap-5">
            <div className="lg:hidden flex justify-center">
              <BrandLogo size={52} href={null} />
            </div>

            <div className="grid gap-1.5 text-center lg:text-left">
              <h2 className="font-serif font-bold text-[22px]">
                {x("লগইন বা সাইন আপ", "Log in or sign up")}
              </h2>
              <p className="text-[14px] text-muted">
                {x(
                  "এক ক্লিকে গুগল দিয়ে শুরু করুন। সম্পূর্ণ বিনামূল্যে।",
                  "Start in one click with Google. Completely free.",
                )}
              </p>
            </div>

            <GoogleButton onClick={signInWithGoogle} loading={loading}>
              {loading
                ? x("Google-এ যাচ্ছে…", "Redirecting to Google…")
                : t("googleLogin")}
            </GoogleButton>

            {shownError && (
              <p className="flex items-start gap-1.5 text-[13px] text-bad">
                <Icon n="CircleAlert" s={14} c="shrink-0 mt-0.5" />
                {shownError}
              </p>
            )}

            {err && !agreed && (
              <p className="flex items-center gap-1.5 text-[13px] text-bad -mt-1">
                <Icon n="CircleAlert" s={14} />
                {x(
                  "চালিয়ে যেতে শর্তাবলি মেনে নিন।",
                  "Please accept the terms to continue.",
                )}
              </p>
            )}

            {/* Consent. Login screen only (user decision): a
                tick/check box instead of the switch used
                everywhere else. 44px target, role=checkbox with
                aria-checked, native button keyboard support. */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                role="checkbox"
                aria-checked={agreed}
                aria-label={x(
                  "গোপনীয়তা নীতি ও শর্তাবলি মেনে নিচ্ছি",
                  "I agree to the Privacy Policy and Terms & Conditions",
                )}
                onClick={() => {
                  setAgreed(!agreed);
                  setErr(false);
                }}
                className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span
                  aria-hidden
                  className={`grid h-[22px] w-[22px] place-items-center rounded-[6px] border-2 transition-colors ${
                    agreed
                      ? "border-accent bg-accent text-accent-c"
                      : "border-line bg-surface text-transparent hover:border-accent"
                  }`}
                >
                  <Icon n="Check" s={15} />
                </span>
              </button>
              <p className="flex-1 text-[13px] text-muted leading-snug">
                {x("আমি ", "I agree to the ")}
                <Link
                  href="/privacy"
                  className="text-accent font-medium underline underline-offset-2"
                >
                  {x("গোপনীয়তা নীতি", "Privacy Policy")}
                </Link>
                {x(" ও ", " and the ")}
                <Link
                  href="/terms"
                  className="text-accent font-medium underline underline-offset-2"
                >
                  {x("শর্তাবলি", "Terms & Conditions")}
                </Link>
                {x(
                  " মেনে নিচ্ছি। সাইন আপ করলে আপনি এগুলো অনুমোদন করছেন।",
                  ". By signing up you approve them.",
                )}
              </p>
            </div>

            <div className="flex items-center gap-3 text-[12px] text-muted">
              <span className="h-px flex-1 bg-line" />
              {x("অথবা", "or")}
              <span className="h-px flex-1 bg-line" />
            </div>

            <button
              type="button"
              onClick={() => router.push("/listings")}
              className="inline-flex items-center justify-center gap-2 h-11 rounded-[6px] border border-line font-semibold text-[15px] hover:bg-surface2 transition-colors cursor-pointer"
            >
              <Icon n="BookOpen" s={18} />
              {t("browse")}
            </button>

            <p className="text-[12px] text-muted text-center">
              {x(
                "লগইন করলে আমাদের শর্তাবলি ও নিরাপত্তা নির্দেশিকা মেনে নেওয়া হয়।",
                "By logging in you accept our terms and safety guide.",
              )}
            </p>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-center gap-1.5 text-[12px] text-muted">
          <Icon n="ShieldCheck" s={14} />
          {x(
            "ফ্রি কমিউনিটি প্ল্যাটফর্ম · স্বেচ্ছাসেবী পরিচালিত · কোনো অগ্রিম পেমেন্ট নেই",
            "Free community platform · volunteer-run · no advance payment",
          )}
        </div>
      </div>
    </div>
  );
}
