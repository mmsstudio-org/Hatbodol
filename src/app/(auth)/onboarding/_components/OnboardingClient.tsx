"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useT2, useSetLang, useLang } from "@/lib/i18n";
import { useTheme } from "@/components/providers";
import {
  Btn,
  CascadeLocation,
  Field,
  Icon,
  P,
  Segmented,
  ThemeSwitcher,
} from "@/components/ui";

export default function OnboardingClient() {
  const x = useT2();
  const setLang = useSetLang();
  const lang = useLang();
  const { theme } = useTheme();
  const router = useRouter();
  const { status } = useSession();
  const [step, setStep] = useState(1);
  const [areaSlug, setAreaSlug] = useState("kachijhuli");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  // Onboarding is only for signed-in users.
  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  if (status === "loading" || status === "unauthenticated") {
    return (
      <div className="min-h-screen bg-bg grid place-items-center p-4">
        <p className="text-[14px] text-muted">
          {x("লোড হচ্ছে…", "Loading…")}
        </p>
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
        body: JSON.stringify({ areaSlug, lang, theme }),
      });
      if (!res.ok) throw new Error("save failed");
      router.push("/listings");
    } catch {
      setSaving(false);
      setSaveError(true);
    }
  };

  return (
    <div className="min-h-screen bg-bg max-w-[520px] mx-auto flex flex-col">
      <header className="p-4">
        <div className="text-[12px] text-muted">
          <P v={step} />/<P v={3} />
        </div>
        <h1 className="font-serif font-bold text-[22px]">
          {step === 1
            ? x("আপনার এলাকা", "Your area")
            : step === 2
              ? x("ভাষা ও থিম", "Language & theme")
              : x("শুরুর আগে", "Before you start")}
        </h1>
      </header>

      <div className="flex-1 p-4 grid gap-4 content-start">
        {step === 1 && (
          <>
            <div className="flex items-center gap-2 bg-accent-s rounded-lg p-3">
              <Icon n="LocateFixed" c="text-accent" />
              <div className="flex-1 text-[14px]">
                {x("আমার কাছাকাছি: কাচিঝুলি", "Near me: Kachijhuli")}
              </div>
              <Btn size="sm">{x("ঠিক আছে", "Use")}</Btn>
            </div>
            <CascadeLocation onAreaChange={setAreaSlug} />
            <p className="text-[13px] text-muted">
              {x(
                "শুধু এলাকা দেখানো হবে, নির্দিষ্ট ঠিকানা নয়।",
                "Only the area is shown, never your exact address.",
              )}
            </p>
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
              <ThemeSwitcher />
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
            <p className="text-[13px] text-muted">
              {x(
                "শুরু করলে হাতবদল-এর শর্তাবলি ও নিরাপত্তা নির্দেশিকা মেনে নেওয়া হয়।",
                "By continuing you accept HatBodol's Terms and Safety Guide.",
              )}
            </p>
          </>
        )}
      </div>

      <div className="p-4 border-t border-line flex gap-2">
        {step > 1 && (
          <Btn v="secondary" full onClick={() => setStep(step - 1)}>
            {x("আগের", "Back")}
          </Btn>
        )}
        <Btn
          full
          size="lg"
          st={saving ? "disabled" : "default"}
          onClick={() => {
            if (saving) return;
            if (step < 3) setStep(step + 1);
            else finish();
          }}
        >
          {saving
            ? x("সংরক্ষণ হচ্ছে…", "Saving…")
            : step < 3
              ? x("পরের ধাপ", "Next")
              : x("শুরু করুন", "Get started")}
        </Btn>
      </div>

      {saveError && (
        <p className="flex items-center gap-1.5 px-4 pb-4 text-[13px] text-bad">
          <Icon n="CircleAlert" s={14} />
          {x(
            "সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
            "Could not save. Please try again.",
          )}
        </p>
      )}
    </div>
  );
}