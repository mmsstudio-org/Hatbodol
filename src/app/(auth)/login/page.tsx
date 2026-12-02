"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT, useT2 } from "@/lib/i18n";
import { Btn, Icon } from "@/components/ui";

export default function LoginPage() {
  const t = useT();
  const x = useT2();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  return (
    <div className="min-h-screen grid place-items-center p-4 bg-bg">
      <div className="w-full max-w-[420px] bg-surface border border-line rounded-lg p-6 md:p-8 grid gap-5">
        <div className="font-serif font-bold text-[32px] text-accent leading-tight">
          {x("হাতবদল", "HatBodol")}
        </div>
        <div className="ledger h-16 leading-[32px] font-serif text-[20px]">
          {t("loginLine")}
        </div>
        <p className="text-[14px] text-muted">
          {x(
            "ময়মনসিংহের ছাত্রছাত্রীদের পুরনো বই কেনাবেচা। বিনামূল্যে।",
            "Used books between students in Mymensingh. Free.",
          )}
        </p>
        <Btn
          size="lg"
          v="secondary"
          icon="LogIn"
          full
          onClick={() => {
            setLoading(true);
            router.push("/onboarding");
          }}
          st={loading ? "disabled" : "default"}
        >
          {t("googleLogin")}
        </Btn>
        <button
          type="button"
          onClick={() => router.push("/listings")}
          className="text-center text-accent underline text-[15px] cursor-pointer"
        >
          {t("browse")}
        </button>
        <p className="text-[12px] text-muted text-center">
          {x(
            "লগইন করলে শর্তাবলি ও নিরাপত্তা নির্দেশিকা মেনে নেওয়া হয়।",
            "By logging in you accept the Terms and Safety Guide.",
          )}
        </p>
        <div className="flex items-center justify-center gap-1 text-[12px] text-muted">
          <Icon n="ShieldCheck" s={14} />
          {x("কোনো অগ্রিম পেমেন্ট নেই", "No advance payment")}
        </div>
      </div>
    </div>
  );
}