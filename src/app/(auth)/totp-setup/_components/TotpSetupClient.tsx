// HatBodol — TOTP setup screen.
// 1. Scan the QR code with an Authenticator app (Google / Microsoft
//    Authenticator, Authy), or type the secret by hand.
// 2. Type the 6-digit code the app shows and verify.
// Admins and Super Admins MUST finish this before /admin. Required
// users must finish it before their account pages. Optional users
// get a clear Skip button. After success the user goes to ?next=
// (default /onboarding).

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon, SkeletonAuthCard } from "@/components/ui";
import TotpChallenge from "@/components/auth/TotpChallenge";
import { safeNext as safeNextPath } from "@/lib/safe-next";

/** Only same-site paths are accepted as ?next= (no open redirect). */
const safeNext = safeNextPath;

interface TotpStatus {
  totpEnabled?: boolean;
  usersEnabled?: boolean;
  usersRequired?: boolean;
  isAdmin?: boolean;
}

export default function TotpSetupClient() {
  const x = useT2();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();
  const next = safeNext(searchParams.get("next"), "/onboarding");
  const [setup, setSetup] = useState<{
    qrDataUrl: string;
    secret: string;
  } | null>(null);
  const [canSkip, setCanSkip] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  // "encryption_key" means the server has no valid ENCRYPTION_KEY:
  // the setup screen shows the fix instead of a generic failure.
  // "generic" is any other start failure.
  const [loadError, setLoadError] = useState<
    "encryption_key" | "generic" | null
  >(null);
  const [copied, setCopied] = useState(false);
  const [backupCodes, setBackupCodes] = useState<{ code: string; used: boolean }[] | null>(null);
  const [codesCopied, setCodesCopied] = useState(false);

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
        return res.json() as Promise<TotpStatus>;
      })
      .then((d) => {
        if (cancelled) return;
        setIsAdmin(Boolean(d.isAdmin));
        // Already set up: nothing to do here. No code is asked on
        // entry any more; sensitive actions ask when needed.
        if (d.totpEnabled) {
          router.push(next);
          return;
        }
        // TOTP is not offered to plain users at all right now.
        if (!d.isAdmin && !d.usersEnabled) {
          router.push(next);
          return;
        }
        setCanSkip(
          !d.isAdmin && Boolean(d.usersEnabled) && !d.usersRequired,
        );
        return fetch("/api/auth/totp/setup", { method: "POST" });
      })
      .then(async (res) => {
        if (!res || cancelled) return;
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(
            body?.error === "encryption_key"
              ? "encryption_key"
              : "setup failed",
          );
        }
        return res.json() as Promise<{
          qrDataUrl: string;
          secret: string;
        }>;
      })
      .then((d) => {
        if (cancelled || !d) return;
        setSetup({ qrDataUrl: d.qrDataUrl, secret: d.secret });
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error && err.message === "encryption_key"
            ? "encryption_key"
            : "generic",
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status, router, next]);

  // After a correct 6-digit code the account is enabled; mint the
  // one-time backup codes and show them before letting the user
  // continue, so a lost device can never lock the account out.
  const finishVerify = async () => {
    try {
      const res = await fetch("/api/auth/totp/backup-codes", {
        method: "POST",
      });
      const data = (await res.json().catch(() => null)) as {
        codes?: { code: string; used: boolean }[];
      } | null;
      if (res.ok && data?.codes?.length) {
        setBackupCodes(data.codes);
        return;
      }
    } catch {
      // fall through to continuing without showing codes
    }
    router.push(next);
  };

  const copyCodes = () => {
    if (!backupCodes) return;
    const text = backupCodes.map((c) => c.code).join("\n");
    const done = () => setCodesCopied(true);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done, done);
    } else {
      done();
    }
  };

  const copySecret = () => {
    if (!setup) return;
    const done = () => setCopied(true);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(setup.secret).then(done, done);
    } else {
      done();
    }
  };

  if (status === "loading" || loading) {
    return (
      <div role="dialog" aria-modal="true" className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
        <div aria-hidden className="absolute inset-0 bg-black/50" />
        <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 w-full sm:w-[440px]">
<SkeletonAuthCard otp label={x("দুই ধাপের যাচাই সেটআপ লোড হচ্ছে", "Loading two-step setup")} />
        </div>
      </div>
    );
  }

  if (loadError || !setup) {
    if (loadError === "encryption_key") {
      return (
        <div role="dialog" aria-modal="true" className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
          <div aria-hidden className="absolute inset-0 bg-black/50" />
          <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-3 w-full sm:w-[440px] max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <h1 className="font-serif font-bold text-[22px]">
              {x(
                "সার্ভারে ENCRYPTION_KEY সেট করা নেই",
                "ENCRYPTION_KEY is not set on the server",
              )}
            </h1>
            <p className="text-[14px] text-muted">
              {x(
                "দুই ধাপের যাচাইকরণের গোপন কোড সংরক্ষণ করতে ৬৪ অক্ষরের একটি ENCRYPTION_KEY লাগে। এটি ছাড়া সেটআপ শুরু করা যাবে না। টার্মিনালে এই কমান্ডটি চালান, তারপর আউটপুটটি .env.local-এ ENCRYPTION_KEY হিসেবে বসিয়ে dev server restart করুন। একবার বসানোর পর এটি আর বদলাবেন না।",
                "Two-step verification needs a 64-character ENCRYPTION_KEY to store its secret. Without it setup cannot start. Run this command in the terminal, paste the output as ENCRYPTION_KEY in .env.local, then restart the dev server. Once set, never change it.",
              )}
            </p>
            <code className="px-3 py-2.5 rounded-lg bg-surface2 border border-line text-[14px] tracking-wide">
              openssl rand -hex 32
            </code>
            <Btn v="secondary" onClick={() => router.refresh()}>
              {x("আবার চেষ্টা করুন", "Try again")}
            </Btn>
          </div>
        </div>
      );
    }
    return (
      <div role="dialog" aria-modal="true" className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
        <div aria-hidden className="absolute inset-0 bg-black/50" />
        <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-3 w-full sm:w-[440px]">
          <p className="text-[15px] text-bad">
            {x(
              "সেটআপ শুরু করা যায়নি। আবার চেষ্টা করুন।",
              "Setup could not start. Please try again.",
            )}
          </p>
          <Btn v="secondary" onClick={() => router.refresh()}>
            {x("আবার চেষ্টা করুন", "Try again")}
          </Btn>
        </div>
      </div>
    );
  }

  return (
    <div role="dialog" aria-modal="true" className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
      <div aria-hidden className="absolute inset-0 bg-black/50" />
      <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-5 w-full sm:w-[540px] max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <div className="grid gap-1.5">
          <span className="w-11 h-11 rounded-full bg-accent-s grid place-items-center text-accent">
            <Icon n="ShieldCheck" s={22} />
          </span>
          <h1 className="font-serif font-bold text-[24px] leading-tight">
            {x("দুই ধাপের যাচাইকরণ চালু করুন", "Turn on two-step verification")}
          </h1>
          <p className="text-[14px] text-muted">
            {isAdmin
              ? x(
                  "অ্যাডমিনদের জন্য এটা বাধ্যতামূলক। Authenticator অ্যাপে কোড দেখে লগইন নিশ্চিত করতে হবে।",
                  "This is mandatory for admins. You will confirm each login with a code from your Authenticator app.",
                )
              : x(
                  "আপনার অ্যাকাউন্ট আরও নিরাপদ থাকবে। Authenticator অ্যাপে কোড দেখে লগইন নিশ্চিত করতে হবে।",
                  "This keeps your account safer. You will confirm login with a code from your Authenticator app.",
                )}
          </p>
        </div>

        <div className="grid gap-2">
          <h2 className="font-bold text-[15px]">
            {x(
              "ধাপ ১: Authenticator অ্যাপে QR কোডটি স্ক্যান করুন",
              "Step 1: Scan this QR code in your Authenticator app",
            )}
          </h2>
          <div className="flex justify-center py-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={setup.qrDataUrl}
              alt={x("TOTP QR কোড", "TOTP QR code")}
              width={240}
              height={240}
              className="rounded-lg border border-line bg-white p-2"
            />
          </div>
          <p className="text-[13px] text-muted text-center">
            {x(
              "স্ক্যান না হলে নিচের গোপন কোডটি অ্যাপে হাতে লিখুন। এই কোডটি কাউকে দেবেন না।",
              "If scanning does not work, type the secret below into the app by hand. Never share this code with anyone.",
            )}
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 min-w-0 px-3 py-2.5 rounded-lg bg-surface2 border border-line text-[14px] tracking-wider break-all">
              {setup.secret}
            </code>
            <Btn
              v="secondary"
              size="sm"
              icon={copied ? "Check" : "Copy"}
              onClick={copySecret}
            >
              {copied
                ? x("কপি হয়েছে", "Copied")
                : x("কপি", "Copy")}
            </Btn>
          </div>
        </div>

        <div className="h-px bg-line" />

        <div className="grid gap-2">
          <h2 className="font-bold text-[15px]">
            {x(
              "ধাপ ২: অ্যাপের ৬ সংখ্যার কোডটি দিয়ে যাচাই করুন",
              "Step 2: Verify with the 6-digit code from the app",
            )}
          </h2>
          <TotpChallenge
            title={x("কোডটি লিখুন", "Enter the code")}
            endpoint="verify"
            onSuccess={() => void finishVerify()}
          />
        </div>

        {canSkip && (
          <div className="grid gap-1.5 justify-items-start">
            <Btn
              v="ghost"
              onClick={() =>
                // ?skippedTotp=1 stops onboarding from showing the
                // optional setup prompt again right after skipping.
                router.push(
                  next === "/onboarding" ||
                    next.startsWith("/onboarding?")
                    ? `${next}${next.includes("?") ? "&" : "?"}skippedTotp=1`
                    : next,
                )
              }
            >
              {x("এখন নয়, এড়িয়ে যান", "Skip for now")}
            </Btn>
            <p className="text-[13px] text-muted">
              {x(
                "পরে প্রোফাইল সেটিংস থেকে যেকোনো সময় চালু করতে পারবেন।",
                "You can turn it on later from your profile settings.",
              )}
            </p>
          </div>
        )}
      </div>

      {backupCodes && (
        <div role="dialog" aria-modal="true" className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
          <div aria-hidden className="absolute inset-0 bg-black/50" />
          <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-3 w-full sm:w-[440px] max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <h1 className="font-serif font-bold text-[20px]">
              {x("ব্যাকআপ কোড সংরক্ষণ করুন", "Save your backup codes")}
            </h1>
            <p className="text-[14px] text-muted">
              {x(
                "ফোন হারালে বা Authenticator অ্যাপ মুছে গেলে এই ১০টি কোডের যেকোনো একটি দিয়ে লগইন করতে পারবেন। প্রতিটি কোড একবারই কাজ করে। এখনই নিরাপদ জায়গায় লিখে বা ডাউনলোড করে রাখুন — এটি আর দেখানো হবে না।",
                "If you lose your phone or delete your Authenticator app, any one of these 10 codes lets you sign in. Each code works once. Save them somewhere safe now — they will not be shown again.",
              )}
            </p>
            <ul className="grid grid-cols-2 gap-2 font-mono text-[15px]">
              {backupCodes.map((c) => (
                <li key={c.code} className="px-3 py-2 rounded-lg bg-surface2 border border-line text-center tracking-wide">
                  {c.code}
                </li>
              ))}
            </ul>
            <Btn v="secondary" icon={codesCopied ? "Check" : "Copy"} onClick={copyCodes}>
              {codesCopied ? x("কপি হয়েছে", "Copied") : x("সব কোড কপি করুন", "Copy all codes")}
            </Btn>
            <Btn size="lg" icon="ShieldCheck" onClick={() => router.push(next)}>
              {x("সংরক্ষণ করেছি, চালিয়ে যান", "I have saved them, continue")}
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}
