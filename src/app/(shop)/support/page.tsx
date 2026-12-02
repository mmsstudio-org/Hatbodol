"use client";

import { useEffect, useState } from "react";
import { useT2, useLang, num } from "@/lib/i18n";
import { Badge, Btn, Chip, Icon } from "@/components/ui";

export default function SupportPage() {
  const x = useT2();
  const lang = useLang();
  const [amount, setAmount] = useState(20);
  const [trx, setTrx] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const trxError =
    trx.length > 0 && trx.trim().length !== 10
      ? x("ট্রানজেকশন আইডি ১০ অক্ষরের হতে হবে", "TrxID must be 10 characters")
      : undefined;

  const rows: [string, string][] = [
    ["9H4K2LMQ1A", "warn"],
    ["7Q2W8ZXN3B", "ok"],
  ];

  return (
    <div className="container py-4 md:py-6">
      <div className="max-w-[560px] grid gap-4">
      <h1 className="font-serif font-bold text-[24px] md:text-[28px]">
        {x("হাতবদলকে সহায়তা করুন", "Support HatBodol")}
      </h1>

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
        <div className="font-semibold">
          {x(
            "এই মাসের খরচ ৳১,২০০, সংগ্রহ ৳৪৫০",
            "This month: cost ৳1,200, raised ৳450",
          )}
        </div>
        <div className="h-3 bg-line rounded-full overflow-hidden">
          <div className="h-full bg-accent w-[37%]" />
        </div>
        <div className="text-[12px] text-muted">
          {x(
            "সার্ভার, এসএমএস ওটিপি ও ডোমেইন। হাতবদল কোনো লাভ করে না।",
            "Server, SMS OTP and domain. HatBodol makes no profit.",
          )}
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {[10, 20, 50, 100].map((a) => (
          <Chip key={a} on={amount === a} onClick={() => setAmount(a)}>
            ৳{lang === "bn" ? num(a, "bn") : a}
          </Chip>
        ))}
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-1 text-[14px]">
        <b>{x("বিকাশ নির্দেশনা", "bKash steps")}</b>
        <div>
          {x("১. বিকাশ → সেন্ড মানি", "1. bKash → Send Money")} · 01XXX-XXXXXX
        </div>
        <div>
          {x(
            "২. পরিমাণ দিন, রেফারেন্সে “হাতবদল” লিখুন",
            "2. Enter amount, reference “HatBodol”",
          )}
        </div>
        <div>{x("৩. নিচে ট্রানজেকশন আইডি দিন", "3. Enter the TrxID below")}</div>
      </div>

      <label className="grid gap-1">
        <span className="text-[13px] font-medium">
          {x("আপনার বিকাশ নম্বর", "Your bKash number")}
        </span>
        <input
          placeholder="01XXX-XXXXXX"
          className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
      </label>

      <label className="grid gap-1">
        <span className="text-[13px] font-medium">
          {x("ট্রানজেকশন আইডি", "TrxID")}
        </span>
        <input
          value={trx}
          onChange={(e) => setTrx(e.target.value)}
          placeholder="9H4K2LMQ1A"
          className={`w-full h-11 px-3 rounded-lg bg-surface border outline-none text-[15px] ${
            trxError ? "border-bad" : "border-line focus:border-accent"
          }`}
        />
        {trxError && (
          <span className="flex items-center gap-1 text-[13px] text-bad">
            <Icon n="CircleAlert" s={14} />
            {trxError}
          </span>
        )}
      </label>

      <Btn
        full
        onClick={() => setToast(x("ধন্যবাদ! যাচাইয়ের পর যোগ হবে", "Thanks! Added after review"))}
      >
        {x("জমা দিন", "Submit")}
      </Btn>

      <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
        {rows.map(([id, tone]) => (
          <div key={id} className="flex justify-between items-center">
            <span className="font-mono">{id}</span>
            {tone === "warn" ? (
              <Badge t="warn">{x("অপেক্ষমাণ", "Pending")}</Badge>
            ) : (
              <Badge t="ok" icon="Check">
                {x("যাচাইকৃত", "Verified")}
              </Badge>
            )}
          </div>
        ))}
      </div>

      <div className="bg-accent-s rounded-lg p-4 grid gap-2">
        <p className="text-[14px]">
          {x(
            "আপনি নতুন দামের চেয়ে অনেক কম দিয়ে বই কিনেছেন — সহায়তা করবেন?",
            "You bought books well below the new price — want to support?",
          )}
        </p>
        <div className="flex gap-2">
          <Btn size="sm" onClick={() => setToast(x("ধন্যবাদ!", "Thank you!"))}>
            {x("সহায়তা করুন", "Support")}
          </Btn>
          <Btn size="sm" v="ghost">
            {x("পরে", "Later")}
          </Btn>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-0 z-50 flex justify-center pointer-events-none">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}