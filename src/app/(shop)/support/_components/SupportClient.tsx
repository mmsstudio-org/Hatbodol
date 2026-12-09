"use client";

import { useEffect, useState } from "react";
import { useT2, useLang, num } from "@/lib/i18n";
import { Btn, Chip, Icon, Toast } from "@/components/ui";

interface SupportInfo {
  monthlyCost: number;
  collected: number;
  bkashNumber: string | null;
  bkashAccountName: string | null;
}

export default function SupportClient() {
  const x = useT2();
  const lang = useLang();
  const [info, setInfo] = useState<SupportInfo | null>(null);
  const [amount, setAmount] = useState(20);
  const [customAmount, setCustomAmount] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [senderName, setSenderName] = useState("");
  const [trx, setTrx] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/support-info")
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        setInfo(d as SupportInfo);
      })
      .catch(() => {
        if (cancelled) return;
        setInfo(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const finalAmount = customAmount.trim()
    ? Number(customAmount)
    : amount;

  const trxError =
    trx.length > 0 && trx.trim().length !== 10
      ? x("ট্রানজেকশন আইডি ১০ অক্ষরের হতে হবে", "TrxID must be 10 characters")
      : undefined;

  const submit = async () => {
    setError(null);
    if (!info?.bkashNumber) {
      setError(x("বিকাশ নম্বর এখনো নির্ধারণ করা হয়নি।", "The bKash number is not set yet."));
      return;
    }
    if (!Number.isInteger(finalAmount) || finalAmount < 10) {
      setError(x("কমপক্ষে ৳১০ অনুদান দিন।", "Donate at least ৳10."));
      return;
    }
    if (trx.trim().length !== 10) {
      setError(x("সঠিক ট্রানজেকশন আইডি দিন।", "Enter the correct TrxID."));
      return;
    }
    if (!senderNumber.trim()) {
      setError(x("আপনার বিকাশ নম্বর দিন।", "Enter your bKash number."));
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/donations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderNumber: senderNumber.trim(),
          senderName: senderName.trim() || undefined,
          trxId: trx.trim(),
          amount: finalAmount,
        }),
      });
      const d = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(
          d.error ?? x("জমা হয়নি। আবার চেষ্টা করুন।", "Could not submit. Try again."),
        );
        return;
      }
      setTrx("");
      setSenderNumber("");
      setSenderName("");
      setCustomAmount("");
      setToast(
        x(
          "ধন্যবাদ! প্রশাসক যাচাই করলে আপনার অনুদান মোটে যোগ হবে।",
          "Thank you! Your donation will be added to the total after an admin verifies it.",
        ),
      );
    } catch {
      setError(x("জমা হয়নি। আবার চেষ্টা করুন।", "Could not submit. Try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const t = (n: number) => (lang === "bn" ? num(n, "bn") : String(n));
  const pct =
    info && info.monthlyCost > 0
      ? Math.min(100, Math.round((info.collected / info.monthlyCost) * 100))
      : 0;

  return (
    <div className="container py-4 md:py-6">
      <div className="grid gap-4">
        <div>
          <h1 className="font-serif font-bold text-[24px] md:text-[28px]">
            {x("হাতবদলকে সহায়তা করুন", "Support HatBodol")}
          </h1>
          <p className="text-[14px] text-muted mt-1">
            {x(
              "হাতবদল সম্পূর্ণ বিনামূল্যে, কোনো কমিশন নেই। সার্ভার ও ডোমেইনের খরচ মেটাতে চাইলে স্বেচ্ছায় অনুদান দিতে পারেন। অনুদান দিলে কোনো বাড়তি সুবিধা পাওয়া যায় না।",
              "HatBodol is completely free, with no commission. If you like, you can donate voluntarily towards the server and domain costs. A donation buys no extra benefit.",
            )}
          </p>
        </div>

        <div className="bg-surface border border-line rounded-lg p-4 grid gap-2">
          {info ? (
            <>
              <div className="font-semibold">
                {x(
                  `এই মাসের খরচ ৳${t(info.monthlyCost)}, সংগ্রহ ৳${t(info.collected)}`,
                  `This month: cost ৳${info.monthlyCost}, raised ৳${info.collected}`,
                )}
              </div>
              <div className="h-3 bg-line rounded-full overflow-hidden">
                <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
              </div>
              <div className="text-[12px] text-muted">
                {pct}% {x("সংগৃহীত", "raised")} ·{" "}
                {x(
                  "শুধু যাচাইকৃত অনুদান গণনায় আসে।",
                  "Only verified donations count.",
                )}
              </div>
            </>
          ) : (
            <p className="text-[14px] text-muted">{x("লোড হচ্ছে…", "Loading…")}</p>
          )}
        </div>

        <div className="bg-surface border border-line rounded-lg p-4 grid gap-2 text-[14px]">
          <b>{x("বিকাশ নির্দেশনা", "bKash steps")}</b>
          {info?.bkashNumber ? (
            <>
              <div>
                {x("১. বিকাশ → সেন্ড মানি", "1. bKash → Send Money")} ·{" "}
                <span className="font-mono font-semibold">{info.bkashNumber}</span>
                {info.bkashAccountName ? ` (${info.bkashAccountName})` : ""}
              </div>
              <div>
                {x(
                  "২. পরিমাণ দিন, রেফারেন্সে “হাতবদল” লিখুন",
                  "2. Enter the amount, write “HatBodol” as the reference",
                )}
              </div>
              <div>{x("৩. নিচে ট্রানজেকশন আইডি দিন", "3. Enter the TrxID below")}</div>
            </>
          ) : (
            <p className="text-muted">
              {x(
                "বিকাশ নম্বর এখনো নির্ধারণ করা হয়নি। প্রশাসক সাইট সেটিংস থেকে নম্বরটি দিলে এখানে দেখা যাবে।",
                "The bKash number is not set yet. It will appear here once an admin adds it in Site Settings.",
              )}
            </p>
          )}
        </div>

        <div>
          <p className="text-[13px] font-medium mb-2">{x("পরিমাণ", "Amount")}</p>
          <div className="flex gap-2 flex-wrap items-center">
            {[10, 20, 50, 100].map((a) => (
              <Chip
                key={a}
                on={customAmount.trim() === "" && amount === a}
                onClick={() => {
                  setAmount(a);
                  setCustomAmount("");
                }}
              >
                ৳{t(a)}
              </Chip>
            ))}
            <input
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value.replace(/[^0-9]/g, ""))}
              placeholder={x("অন্য পরিমাণ", "Other amount")}
              inputMode="numeric"
              className="h-10 w-32 px-3 rounded-full bg-surface border border-line outline-none text-[14px] focus:border-accent"
            />
          </div>
        </div>

        <label className="grid gap-1">
          <span className="text-[13px] font-medium">
            {x("আপনার নাম (ঐচ্ছিক)", "Your name (optional)")}
          </span>
          <input
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </label>

        <label className="grid gap-1">
          <span className="text-[13px] font-medium">
            {x("আপনার বিকাশ নম্বর", "Your bKash number")}
          </span>
          <input
            value={senderNumber}
            onChange={(e) => setSenderNumber(e.target.value)}
            placeholder="01XXXXXXXXX"
            inputMode="tel"
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </label>

        <label className="grid gap-1">
          <span className="text-[13px] font-medium">
            {x("ট্রানজেকশন আইডি", "TrxID")}
          </span>
          <input
            value={trx}
            onChange={(e) => setTrx(e.target.value.toUpperCase())}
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

        {error && (
          <p className="px-4 py-3 rounded-lg bg-bad-s border border-bad/40 text-[14px]">
            {error}
          </p>
        )}

        <Btn full st={submitting ? "disabled" : "default"} onClick={() => void submit()}>
          {submitting ? x("জমা হচ্ছে…", "Submitting…") : x("জমা দিন", "Submit")}
        </Btn>

        <div className="bg-surface border border-line rounded-lg p-4 grid gap-2 text-[14px]">
          <b>{x("যাচাই কীভাবে হয়", "How verification works")}</b>
          <p className="text-muted leading-relaxed">
            {x(
              "জমা দেওয়ার পর আপনার অনুদান প্রশাসকের যাচাইয়ের অপেক্ষায় থাকে। প্রশাসক বিকাশের ট্রানজেকশন আইডি মিলিয়ে দেখেন; যাচাই হলে তবেই তা উপরের মোটে যোগ হয়। ভুল বা ইতিমধ্যে জমা দেওয়া ট্রানজেকশন আইডি বাতিল করা হয়।",
              "After you submit, your donation waits for an admin to verify it. The admin checks the bKash transaction ID; only then is it added to the total above. Wrong or already-submitted transaction IDs are rejected.",
            )}
          </p>
          <p className="text-muted leading-relaxed">
            {x(
              "অনুদান নিয়ে কোনো প্রশ্ন থাকলে বা ভুল তথ্য জমা দিয়ে থাকলে সাইটের ভেতরে রিপোর্ট করুন; প্রশাসক দেখবেন।",
              "If you have a question about a donation, or submitted wrong details, report from inside the site and an admin will look into it.",
            )}
          </p>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
          <Toast>{toast}</Toast>
        </div>
      )}
    </div>
  );
}
