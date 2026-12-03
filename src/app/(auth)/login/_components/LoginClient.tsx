"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT, useT2 } from "@/lib/i18n";
import { Icon } from "@/components/ui";
import BrandLogo from "@/components/site/BrandLogo";
import GoogleButton from "./GoogleButton";

export default function LoginClient() {
  const t = useT();
  const x = useT2();
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(false);

  const benefits: [string, string][] = [
    ["কাছের এলাকায় বই কেনাবেচা", "Buy and sell books in nearby areas"],
    ["অগ্রিম পেমেন্ট ছাড়া নিরাপদ লেনদেন", "Safe dealing without advance payment"],
    ["SSC থেকে বিশ্ববিদ্যালয় — সব শ্রেণি", "All sections, from SSC to university"],
  ];

  const signIn = () => {
    if (!agreed) {
      setErr(true);
      return;
    }
    setLoading(true);
    router.push("/onboarding");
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

        <div className="mt-6 md:mt-10 grid gap-8 lg:grid-cols-2 lg:items-center max-w-[980px] mx-auto">
          {/* Brand panel */}
          <div className="hidden lg:grid gap-5 content-start">
            <BrandLogo size={64} href={null} />
            <h1 className="font-serif font-bold text-[34px] leading-tight">
              {x("হাতবদল-এ স্বাগতম", "Welcome to HatBodol")}
            </h1>
            <p className="text-[15px] text-muted max-w-md">
              {x(
                "ময়মনসিংহের ছাত্রছাত্রীদের পুরনো বই কেনাবেচার স্থানীয় বোর্ড। অগ্রিম নয় — সামনে দেখে, নগদে।",
                "The local board for students in Mymensingh to trade used books. No advance — inspect and pay cash.",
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
          <div className="w-full max-w-[440px] mx-auto lg:mx-0 bg-surface border border-line rounded-2xl shadow-sm p-6 md:p-8 grid gap-5">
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

            <GoogleButton onClick={signIn} loading={loading}>
              {t("googleLogin")}
            </GoogleButton>

            {err && !agreed && (
              <p className="flex items-center gap-1.5 text-[13px] text-bad -mt-1">
                <Icon n="CircleAlert" s={14} />
                {x(
                  "চালিয়ে যেতে শর্তাবলি মেনে নিন।",
                  "Please accept the terms to continue.",
                )}
              </p>
            )}

            {/* Consent */}
            <div className="flex items-start gap-2.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={agreed}
                aria-label={x("শর্তাবলি মেনে নিন", "Accept the terms")}
                onClick={() => {
                  setAgreed((v) => !v);
                  setErr(false);
                }}
                className={`mt-0.5 w-5 h-5 shrink-0 rounded-[4px] border grid place-items-center cursor-pointer transition-colors ${
                  agreed
                    ? "bg-accent border-accent text-accent-c"
                    : err
                      ? "border-bad bg-surface"
                      : "border-muted bg-surface"
                }`}
              >
                {agreed && <Icon n="Check" s={14} />}
              </button>
              <p className="text-[13px] text-muted leading-snug">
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
            "অলাভজনক · স্বেচ্ছাসেবী পরিচালিত · কোনো অগ্রিম পেমেন্ট নেই",
            "Non-profit · volunteer-run · no advance payment",
          )}
        </div>
      </div>
    </div>
  );
}
