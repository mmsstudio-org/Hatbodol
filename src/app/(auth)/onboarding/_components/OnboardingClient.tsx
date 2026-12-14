// HatBodol — onboarding, rebuilt professional and minimal.
// Mobile first, responsive, Tailwind `container` for width, no max-w-*
// anywhere. Three steps: 1 Area, 2 Language & theme, 3 Before you
// start. Finishing saves area / language / theme to the profile
// (POST /api/onboarding). Users who already finished onboarding are
// sent straight on (to ?next= when login carried a destination,
// else /listings), so a successful login never loops back here.

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useT2, useSetLang, useLang, num } from "@/lib/i18n";
import { useTheme } from "@/components/providers";
import { setAnalyticsUserProperties, trackEvent } from "@/lib/analytics";
import { finalNext, loginHref } from "@/lib/safe-next";
import BrandLogo from "@/components/site/BrandLogo";
import {
  Btn,
  CascadeLocation,
  Field,
  Icon,
  Segmented,
  ThemeSwitcher,
  SkeletonBlock,
  SkeletonForm,
  SkeletonText,
} from "@/components/ui";

const STEPS = 3;

export default function OnboardingClient() {
  const x = useT2();
  const setLang = useSetLang();
  const lang = useLang();
  const { theme } = useTheme();
  const router = useRouter();
  const { status } = useSession();
  const [step, setStep] = useState(1);
  const [areaSlug, setAreaSlug] = useState("");
  const [areaSkipped, setAreaSkipped] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [checking, setChecking] = useState(true);

  // Signed-out users belong on /login. Signed-in users are routed
  // by TOTP state first: admins without TOTP go to setup, required
  // users go to setup, and optional users get the setup prompt once
  // (Skip sends them back here with ?skippedTotp=1 so the prompt
  // does not loop). Only then do finished users go to /listings.
  useEffect(() => {
    // Final destination after onboarding, when login carried one
    // (?next= from a guest sign-in state). Safe same-site only.
    const destination =
      finalNext(
        new URLSearchParams(window.location.search).get("next"),
      ) ?? "/listings";
    const onboardingPath =
      destination === "/listings"
        ? "/onboarding"
        : `/onboarding?next=${encodeURIComponent(destination)}`;
    if (status === "unauthenticated") {
      router.push(
        destination === "/listings" ? "/login" : loginHref(destination),
      );
      return;
    }
    if (status === "authenticated") {
      const skipped =
        typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("skippedTotp") ===
          "1";
      let cancelled = false;
      Promise.all([
        fetch("/api/auth/totp/status")
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null) as Promise<{
          isAdmin?: boolean;
          needsSetup?: boolean;
          usersEnabled?: boolean;
          totpEnabled?: boolean;
        } | null>,
        fetch("/api/onboarding")
          .then((r) => (r.ok ? r.json() : { done: false }))
          .catch(() => ({ done: false })) as Promise<{
          done?: boolean;
        }>,
      ])
        .then(([totp, onboard]) => {
          if (cancelled) return;
          if (totp?.needsSetup) {
            router.push(
              `/totp-setup?next=${encodeURIComponent(onboardingPath)}`,
            );
            return;
          }
          if (
            !skipped &&
            totp &&
            !totp.isAdmin &&
            totp.usersEnabled &&
            !totp.totpEnabled
          ) {
            router.push(
              `/totp-setup?next=${encodeURIComponent(onboardingPath)}`,
            );
            return;
          }
          if (onboard.done) router.push(destination);
          else setChecking(false);
        })
        .catch(() => {
          if (!cancelled) setChecking(false);
        });
      return () => {
        cancelled = true;
      };
    }
  }, [status, router]);

  if (status === "loading" || status === "unauthenticated" || checking) {
    return (
      <div className="min-h-screen bg-bg">
        <div className="container py-6 md:py-10">
          <div
            className="grid gap-6 md:gap-8 lg:grid-cols-[1fr_360px] lg:items-start"
            aria-busy="true"
            aria-label={x("অনবোর্ডিং লোড হচ্ছে", "Loading onboarding")}
          >
            <div className="hidden content-start gap-5 pt-2 lg:grid" aria-hidden>
              <SkeletonBlock className="h-14 w-14 rounded-lg" />
              <SkeletonBlock className="h-10 w-64" />
              <SkeletonText lines={3} />
              <SkeletonText lines={3} />
            </div>
            <SkeletonForm
              fields={4}
              label={x("অনবোর্ডিং লোড হচ্ছে", "Loading onboarding")}
            />
          </div>
        </div>
      </div>
    );
  }

  const finish = async () => {
    setSaving(true);
    setSaveError(false);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ areaSlug: areaSkipped ? "" : areaSlug, lang, theme }),
      });
      if (!res.ok) throw new Error("save failed");
      trackEvent("onboarding_complete", { area_slug: areaSkipped ? "" : areaSlug });
      setAnalyticsUserProperties({ home_area_slug: areaSkipped ? "" : areaSlug });
      router.push(
        finalNext(
          new URLSearchParams(window.location.search).get("next"),
        ) ?? "/listings",
      );
    } catch {
      setSaving(false);
      setSaveError(true);
    }
  };

  const stepLabels = [
    x("এলাকা", "Area"),
    x("ভাষা ও থিম", "Language & theme"),
    x("শুরুর আগে", "Before you start"),
  ];

  return (
    <div className="min-h-screen bg-bg">
      <div className="container py-6 md:py-10">
        <div className="grid gap-6 md:gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
          {/* Intro panel: desktop only, keeps the form focused */}
          <div className="hidden lg:grid gap-5 content-start pt-2">
            <BrandLogo size={56} href={null} />
            <h1 className="font-serif font-bold text-[32px] leading-tight">
              {x("প্রায় হয়ে গেছে", "Almost there")}
            </h1>
            <p className="text-[15px] text-muted">
              {x(
                "তিনটি ছোট ধাপ শেষ করুন। আপনার এলাকা জানলে কাছের বইগুলো আগে দেখাতে পারব। ঠিকানা কখনো দেখানো হয় না।",
                "Three small steps. Knowing your area lets us show nearby books first. Your exact address is never shown.",
              )}
            </p>
            <ul className="grid gap-3">
              {[
                ["MapPin", x("শুধু এলাকা দেখানো হয়", "Only the area is shown")],
                ["ShieldCheck", x("যোগাযোগ গোপন রাখা হয়", "Contact stays hidden")],
                ["HandCoins", x("অগ্রিম টাকা নয়, নগদে", "No advance, pay cash")],
              ].map(([ic, label]) => (
                <li key={label} className="flex items-center gap-2.5 text-[14px]">
                  <Icon n={ic} s={18} c="text-accent shrink-0" />
                  {label}
                </li>
              ))}
            </ul>
          </div>

          {/* Form card */}
          <div className="bg-surface border border-line rounded-lg">
            {/* Step indicator */}
            <div className="px-5 pt-5 md:px-6 md:pt-6">
              <div className="flex items-center gap-2" aria-label={x("অগ্রগতি", "Progress")}>
                {stepLabels.map((label, i) => {
                  const n = i + 1;
                  const done = n < step;
                  const current = n === step;
                  return (
                    <div key={label} className="flex items-center gap-2 flex-1 last:flex-none">
                      <span
                        className={`w-8 h-8 shrink-0 rounded-full grid place-items-center text-[13px] font-semibold border ${
                          done
                            ? "bg-accent border-accent text-accent-c"
                            : current
                              ? "border-accent text-accent"
                              : "border-line text-muted"
                        }`}
                      >
                        {done ? <Icon n="Check" s={15} /> : num(n, lang)}
                      </span>
                      <span
                        className={`hidden sm:block text-[13px] whitespace-nowrap ${
                          current ? "font-semibold text-ink" : "text-muted"
                        }`}
                      >
                        {label}
                      </span>
                      {n < STEPS && <span className="h-px flex-1 bg-line" />}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-5 md:p-6 grid gap-5">
              <div className="grid gap-1">
                <h2 className="font-serif font-bold text-[22px]">
                  {step === 1
                    ? x("আপনার এলাকা", "Your area")
                    : step === 2
                      ? x("ভাষা ও থিম", "Language & theme")
                      : x("শুরুর আগে", "Before you start")}
                </h2>
                <p className="text-[14px] text-muted">
                  {step === 1
                    ? x(
                        "বিভাগ, জেলা, উপজেলা ও এলাকা বেছে নিন।",
                        "Pick your division, district, upazila and area.",
                      )
                    : step === 2
                      ? x(
                          "যেভাবে দেখতে স্বাচ্ছন্দ্য, সেভাবে সাজান।",
                          "Set it up the way you like to see it.",
                        )
                      : x(
                          "হাতবদল কীভাবে কাজ করে, এক নজরে দেখে নিন।",
                          "A quick look at how HatBodol works.",
                        )}
                </p>
              </div>

              {step === 1 && (
                <>
                  <CascadeLocation
                    onAreaChange={(slug) => {
                      setAreaSlug(slug);
                      if (slug) setAreaSkipped(false);
                    }}
                  />
                  <p className="text-[13px] text-muted">
                    {x(
                      "শুধু এলাকা দেখানো হবে, নির্দিষ্ট ঠিকানা নয়। এলাকা এখন ঠিক না করলেও চলবে, পরে সেটিংস থেকে ঠিক করা যাবে।",
                      "Only the area is shown, never your exact address. You can also set your area later in Settings.",
                    )}
                  </p>
                  <Btn
                    v="secondary"
                    full
                    onClick={() => {
                      setAreaSkipped(true);
                      setAreaSlug("");
                      setStep(2);
                    }}
                  >
                    {x("পরে ঠিক করবো", "Skip for now")}
                  </Btn>
                </>
              )}

              {step === 2 && (
                <>
                  <Field label={x("ভাষা", "Language")}>
                    <Segmented
                      items={[x("বাংলা", "Bengali"), "English"]}
                      active={lang === "bn" ? 0 : 1}
                      onChange={(i) => setLang(i === 0 ? "bn" : "en")}
                    />
                  </Field>
                  <Field label={x("থিম", "Theme")}>
                    <ThemeSwitcher full />
                  </Field>
                </>
              )}

              {step === 3 && (
                <>
                  <div className="bg-surface border border-line rounded-lg p-4 grid gap-3">
                    {[
                      ["ShieldCheck", x("যোগাযোগ গোপন রাখা হয়", "Contact stays hidden")],
                      ["HandCoins", x("অগ্রিম টাকা নয়, নগদে", "No advance, pay cash")],
                      ["Users", x("শুধু ছাত্রছাত্রীদের জন্য", "For students only")],
                    ].map(([ic, label]) => (
                      <div key={label} className="flex items-center gap-3 text-[14px]">
                        <Icon n={ic} c="text-accent" />
                        {label}
                      </div>
                    ))}
                  </div>
                  {areaSkipped && (
                    <p className="text-[13px] text-muted">
                      {x(
                        "এলাকা এখনো ঠিক করা হয়নি। অ্যাডমিন এলাকা চালু করলে সেটিংস থেকে নিজের এলাকা ঠিক করে নিতে পারবেন।",
                        "No area set yet. Once an admin enables areas, you can set yours in Settings.",
                      )}
                    </p>
                  )}
                  <p className="text-[13px] text-muted">
                    {x(
                      "শুরু করলে হাতবদল-এর শর্তাবলি ও নিরাপত্তা নির্দেশিকা মেনে নেওয়া হয়।",
                      "By continuing you accept HatBodol's Terms and Safety Guide.",
                    )}
                  </p>
                </>
              )}

              {saveError && (
                <p className="flex items-center gap-1.5 text-[13px] text-bad">
                  <Icon n="CircleAlert" s={14} />
                  {x(
                    "সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
                    "Could not save. Please try again.",
                  )}
                </p>
              )}

              {step === 1 && !areaSlug && !areaSkipped && (
                <p className="text-[13px] text-muted">
                  {x(
                    "এলাকা বেছে নিন, অথবা উপরের পরে ঠিক করবো বাটনে চাপুন।",
                    "Choose your area, or tap Skip for now above.",
                  )}
                </p>
              )}
              <div className="flex gap-2 pt-1">
                {step > 1 && (
                  <Btn
                    v="secondary"
                    full
                    onClick={() => setStep(step - 1)}
                  >
                    {x("আগের", "Back")}
                  </Btn>
                )}
                <Btn
                  full
                  size="lg"
                  st={saving || (step === 1 && !areaSlug && !areaSkipped) ? "disabled" : "default"}
                  onClick={() => {
                    if (saving) return;
                    if (step === 1 && !areaSlug && !areaSkipped) return;
                    if (step < STEPS) setStep(step + 1);
                    else finish();
                  }}
                >
                  {saving
                    ? x("সংরক্ষণ হচ্ছে…", "Saving…")
                    : step < STEPS
                      ? x("পরের ধাপ", "Next")
                      : x("শুরু করুন", "Get started")}
                </Btn>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
