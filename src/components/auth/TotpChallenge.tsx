// HatBodol — reusable TOTP code entry.
// Used by the login challenge page (/totp-challenge) and, from
// Step 3 on, by the sensitive-action prompt modal: the caller shows
// this, and on a correct code it calls onSuccess (Step 3 retries
// the blocked action there). No secret ever passes through here,
// only the 6-digit code the user types.

"use client";

import { useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon } from "@/components/ui";

export default function TotpChallenge({
  title,
  endpoint = "challenge",
  onSuccess,
}: {
  title?: string;
  /** "challenge" for login / sensitive actions, "verify" for the
   *  first code on the setup screen (TOTP is not enabled yet). */
  endpoint?: "challenge" | "verify";
  onSuccess?: () => void;
}) {
  const x = useT2();
  const [code, setCode] = useState("");
  const [backup, setBackup] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const clean = backup
      ? code.toUpperCase().replace(/[^A-Z0-9]/g, "")
      : code.replace(/\D/g, "");
    if (backup ? clean.length !== 8 : clean.length !== 6) {
      setError(
        backup
          ? x("৮ অক্ষরের ব্যাকআপ কোডটি লিখুন।", "Enter the 8-character backup code.")
          : x("৬ সংখ্যার কোডটি লিখুন।", "Enter the 6-digit code."),
      );
      return;
    }
    setChecking(true);
    setError(null);
    fetch(`/api/auth/totp/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: clean }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("wrong code");
        onSuccess?.();
      })
      .catch(() =>
        setError(x("কোডটি মেলেনি। আবার চেষ্টা করুন।", "Wrong code. Try again.")),
      )
      .finally(() => setChecking(false));
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <h2 className="font-serif font-bold text-[20px]">
          {title ??
            x("যাচাইকরণ কোড দিন", "Enter your verification code")}
        </h2>
        <p className="text-[14px] text-muted">
          {backup
            ? x(
                "সংরক্ষণ করা ব্যাকআপ কোডগুলোর একটি লিখুন। প্রতিটি কোড একবারই ব্যবহার করা যায়।",
                "Enter one of your saved backup codes. Each code works once.",
              )
            : x(
                "আপনার Authenticator অ্যাপে HatBodol এর ৬ সংখ্যার কোডটি দেখে এখানে লিখুন।",
                "Open your Authenticator app and enter the 6-digit code for HatBodol.",
              )}
        </p>
      </div>
      <label className="grid gap-1">
        <span className="text-[13px] font-medium">
          {backup
            ? x("ব্যাকআপ কোড", "Backup code")
            : x("৬ সংখ্যার কোড", "6-digit code")}
        </span>
        <input
          value={code}
          onChange={(e) =>
            setCode(
              backup
                ? e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9-]/g, "")
                    .slice(0, 9)
                : e.target.value.replace(/\D/g, "").slice(0, 6),
            )
          }
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          inputMode={backup ? "text" : "numeric"}
          autoComplete="one-time-code"
          placeholder={backup ? "XXXX-XXXX" : "123456"}
          className="w-full h-12 px-3 rounded-lg bg-surface border border-line outline-none text-[18px] tracking-[0.3em] text-center focus:border-accent"
        />
      </label>
      {error && (
        <p className="flex items-start gap-1.5 text-[13px] text-bad">
          <Icon n="CircleAlert" s={14} c="shrink-0 mt-0.5" />
          {error}
        </p>
      )}
      <Btn
        size="lg"
        icon="ShieldCheck"
        st={checking ? "disabled" : "default"}
        onClick={submit}
      >
        {checking
          ? x("যাচাই হচ্ছে…", "Verifying…")
          : x("যাচাই করুন", "Verify")}
      </Btn>
      {endpoint === "challenge" && (
        <button
          type="button"
          className="text-[13px] text-accent underline underline-offset-2 justify-self-start cursor-pointer"
          onClick={() => {
            setBackup((b) => !b);
            setCode("");
            setError(null);
          }}
        >
          {backup
            ? x("Authenticator কোড ব্যবহার করুন", "Use an Authenticator code")
            : x("ব্যাকআপ কোড ব্যবহার করুন", "Use a backup code")}
        </button>
      )}
    </div>
  );
}
