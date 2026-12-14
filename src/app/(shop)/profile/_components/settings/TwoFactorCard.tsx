"use client";

// HatBodol — profile settings card. Split out of
// SettingsSections.tsx; behaviour unchanged.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { num, useT2 } from "@/lib/i18n";
import { Badge, Btn } from "@/components/ui";
import TotpConfirmModal, { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";
import { StatusMsg, cardClass, type Status } from "./settings-shared";

/* ---------- Two-step verification (TOTP) ---------- */

/**
 * Shows the account's 2FA state on the profile and lets a normal
 * user regenerate backup codes or turn 2FA off (with a fresh code).
 * Admins and Super Admins must keep 2FA on; for them the Disable
 * button is shown disabled with a short explanation.
 */
export function TwoFactorCard() {
  const x = useT2();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [codes, setCodes] = useState<
    { code: string | null; used: boolean }[] | null
  >(null);
  const [viewable, setViewable] = useState(true);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Status>(null);
  const [retry, setRetry] = useState<(() => void) | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["auth", "totp-status"],
    queryFn: () =>
      apiGet<{
        totpEnabled: boolean;
        isAdmin: boolean;
        usersEnabled: boolean;
        usersRequired: boolean;
        backupCodesRemaining: number;
        backupCodesTotal: number;
      }>("/api/auth/totp/status"),
    staleTime: 30_000,
  });

  const copyCodes = () => {
    if (!codes) return;
    const done = () => setCopied(true);
    const text = codes
      .filter((c) => !c.used && c.code)
      .map((c) => c.code)
      .join("\n");
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(done, done);
    } else {
      done();
    }
  };

  const loadCodes = async (
    run: () => Promise<Response>,
    failText: string,
  ) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await run();
      if (await responseNeedsTotp(res)) {
        setRetry(() => () => void loadCodes(run, failText));
        return;
      }
      if (!res.ok) throw new Error("failed");
      const d = (await res.json()) as {
        codes?: { code: string | null; used: boolean }[];
        viewable?: boolean;
      };
      setCodes(d.codes ?? []);
      setViewable(d.viewable !== false);
      setConfirmRotate(false);
      setCopied(false);
      void queryClient.invalidateQueries({ queryKey: ["auth", "totp-status"] });
    } catch {
      setMsg({ ok: false, text: failText });
    } finally {
      setBusy(false);
    }
  };

  const viewCodes = () =>
    loadCodes(
      () => fetch("/api/auth/totp/backup-codes?view=1"),
      x("কোড দেখানো যায়নি।", "Could not show the codes."),
    );

  const generateCodes = () =>
    loadCodes(
      () => fetch("/api/auth/totp/backup-codes", { method: "POST" }),
      x("নতুন কোড তৈরি করা যায়নি।", "Could not create new codes."),
    );

  const rotateCodes = () =>
    loadCodes(
      () =>
        fetch("/api/auth/totp/backup-codes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rotate: true, confirm: true }),
        }),
      x("নতুন কোড তৈরি করা যায়নি।", "Could not create new codes."),
    );

  const downloadCodes = () => {
    if (!codes) return;
    const text =
      "HatBodol backup codes\n" +
      codes
        .map((c) => `${c.code ?? "----"}${c.used ? " (used)" : ""}`)
        .join("\n") +
      "\n";
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/plain" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "hatbodol-backup-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const disable = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/auth/totp/disable", { method: "POST" });
      if (await responseNeedsTotp(res)) {
        setRetry(() => () => void disable());
        return;
      }
      const d = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        setMsg({
          ok: false,
          text:
            d?.error === "admin_totp_required"
              ? x(
                  "Admin account থেকে দুই ধাপের যাচাই বন্ধ করা যাবে না।",
                  "Two-step verification cannot be turned off for an admin account.",
                )
              : x("বন্ধ করা যায়নি।", "Could not turn it off."),
        });
        return;
      }
      setMsg({
        ok: true,
        text: x("দুই ধাপের যাচাই বন্ধ হয়েছে।", "Two-step verification is off."),
      });
      void queryClient.invalidateQueries({ queryKey: ["auth", "totp-status"] });
    } catch {
      setMsg({
        ok: false,
        text: x("বন্ধ করা যায়নি।", "Could not turn it off."),
      });
    } finally {
      setBusy(false);
    }
  };

  const enabled = data?.totpEnabled === true;
  const isAdmin = data?.isAdmin === true;

  // Visibility (14 Dec 2026): admins always see the card. Normal
  // users see it only when 2FA is available or required for users,
  // or when they already enrolled. Render nothing while loading so
  // the card never flashes for users who should not see it.
  const visible =
    isAdmin || enabled || data?.usersEnabled === true || data?.usersRequired === true;
  if (isLoading || (data && !visible)) return null;

  return (
    <section className={cardClass} aria-labelledby="settings-2fa">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 id="settings-2fa" className="font-semibold">
          {x("দুই ধাপের যাচাই", "Two-step verification")}
        </h2>
        <Badge t={enabled ? "ok" : "mute"}>
          {enabled ? x("চালু", "On") : x("বন্ধ", "Off")}
        </Badge>
      </div>
      <p className="text-[13px] text-muted">
        {x(
          "Authenticator অ্যাপ দিয়ে লগইন ও গুরুত্বপূর্ণ কাজে একটি অতিরিক্ত কোড লাগবে।",
          "An extra code from your Authenticator app is required for sign-in and important actions.",
        )}
      </p>

      {enabled ? (
        <div className="grid gap-3">
          <p className="text-[13px] text-muted">
            {x(
              `অবশিষ্ট ব্যাকআপ কোড: ${num(data?.backupCodesRemaining ?? 0, "bn")}`,
              `Backup codes remaining: ${data?.backupCodesRemaining ?? 0}`,
            )}
          </p>
          <div className="flex gap-2 flex-wrap">
            {(data?.backupCodesTotal ?? 0) === 0 ? (
              <Btn
                v="secondary"
                icon="KeyRound"
                st={busy ? "disabled" : "default"}
                onClick={() => void generateCodes()}
              >
                {x("ব্যাকআপ কোড তৈরি করুন", "Generate backup codes")}
              </Btn>
            ) : (
              <Btn
                v="secondary"
                icon="Eye"
                st={busy ? "disabled" : "default"}
                onClick={() => void viewCodes()}
              >
                {x("ব্যাকআপ কোড দেখুন", "View backup codes")}
              </Btn>
            )}
            {isAdmin ? (
              <Btn v="secondary" icon="Lock" st="disabled">
                {x("বন্ধ করা যাবে না (Admin)", "Cannot turn off (admin)")}
              </Btn>
            ) : (
              <Btn
                v="danger"
                icon="ShieldOff"
                st={busy ? "disabled" : "default"}
                onClick={() => void disable()}
              >
                {x("দুই ধাপের যাচাই বন্ধ করুন", "Turn off two-step")}
              </Btn>
            )}
          </div>
          {isAdmin && (
            <p className="text-[12px] text-muted">
              {x(
                "Admin account-এ দুই ধাপের যাচাই বাধ্যতামূলক, তাই বন্ধ করার অপশন নেই।",
                "Two-step verification is mandatory for admin accounts, so it cannot be turned off.",
              )}
            </p>
          )}
        </div>
      ) : (
        <div className="grid gap-2 justify-items-start">
          <Btn
            icon="ShieldCheck"
            onClick={() => {
              router.push("/totp-setup?next=/profile");
            }}
          >
            {x("দুই ধাপের যাচাই চালু করুন", "Turn on two-step verification")}
          </Btn>
          {data?.usersRequired && (
            <p className="text-[12px] text-bad">
              {x(
                "এই সাইটে দুই ধাপের যাচাই বাধ্যতামূলক।",
                "Two-step verification is required on this site.",
              )}
            </p>
          )}
        </div>
      )}

      <StatusMsg msg={msg} />

      {codes && (
        <div role="dialog" aria-modal="true" className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
          <div aria-hidden className="absolute inset-0 bg-black/50" onClick={() => setCodes(null)} />
          <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-3 w-full sm:w-[440px] max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-serif font-bold text-[18px]">
                {x("ব্যাকআপ কোড", "Backup codes")}
              </h3>
              <button
                type="button"
                aria-label={x("বন্ধ করুন", "Close")}
                className="w-11 h-11 -m-2 grid place-items-center rounded-md hover:bg-surface2 cursor-pointer text-[18px]"
                onClick={() => setCodes(null)}
              >
                ×
              </button>
            </div>
            {viewable ? (
              <>
                <p className="text-[13px] text-muted">
                  {x(
                    "প্রতিটি কোড একবারই কাজ করে। ব্যবহৃত কোড কাটা দেখাচ্ছে। নিরাপদ জায়গায় সংরক্ষণ করুন।",
                    "Each code works once. Used codes are crossed out. Keep them somewhere safe.",
                  )}
                </p>
                <ul className="grid grid-cols-2 gap-2 font-mono text-[15px]">
                  {codes.map((c, i) => (
                    <li
                      key={`${c.code}-${i}`}
                      className={`px-3 py-2 rounded-lg bg-surface2 border border-line text-center tracking-wide ${c.used ? "line-through text-muted" : ""}`}
                    >
                      {c.code}
                      {c.used && (
                        <span className="block text-[11px] font-sans no-underline">
                          {x("ব্যবহৃত", "Used")}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2 flex-wrap">
                  <Btn v="secondary" icon={copied ? "Check" : "Copy"} onClick={copyCodes}>
                    {copied ? x("কপি হয়েছে", "Copied") : x("অব্যবহৃত কোড কপি করুন", "Copy unused codes")}
                  </Btn>
                  <Btn v="secondary" icon="Download" onClick={downloadCodes}>
                    {x("ডাউনলোড", "Download")}
                  </Btn>
                </div>
              </>
            ) : (
              <p className="text-[13px] text-muted">
                {x(
                  "এই কোডগুলো পুরনো পদ্ধতিতে তৈরি, তাই আর দেখানো যাচ্ছে না। নতুন কোড নিলে পুরনোগুলো বাতিল হয়ে যাবে, আর নতুনগুলো পরে আবার দেখতে পারবেন।",
                  "These codes were created the old way and cannot be shown again. Getting new codes cancels the old ones, and the new ones can be viewed later.",
                )}
              </p>
            )}
            {confirmRotate ? (
              <div className="grid gap-2 border-t border-dashed border-line pt-3">
                <p className="text-[13px]">
                  {x(
                    "নিশ্চিত তো? সব পুরনো কোড এখনই বাতিল হয়ে যাবে।",
                    "Are you sure? All old codes stop working immediately.",
                  )}
                </p>
                <div className="flex gap-2 flex-wrap">
                  <Btn
                    v="danger"
                    icon="RefreshCw"
                    st={busy ? "disabled" : "default"}
                    onClick={() => void rotateCodes()}
                  >
                    {x("হ্যাঁ, নতুন কোড দিন", "Yes, get new codes")}
                  </Btn>
                  <Btn v="secondary" onClick={() => setConfirmRotate(false)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                </div>
              </div>
            ) : (
              <div className="flex gap-2 flex-wrap border-t border-dashed border-line pt-3">
                <Btn
                  v="secondary"
                  icon="RefreshCw"
                  st={busy ? "disabled" : "default"}
                  onClick={() => setConfirmRotate(true)}
                >
                  {x("নতুন কোড নিন (পুরনো বাতিল)", "Get new codes (cancels old)")}
                </Btn>
                <Btn onClick={() => setCodes(null)}>
                  {x("বন্ধ করুন", "Done")}
                </Btn>
              </div>
            )}
          </div>
        </div>
      )}

      {retry && (
        <TotpConfirmModal
          title={x("নিশ্চিত করতে কোড দিন", "Enter your code to continue")}
          onClose={() => setRetry(null)}
          onVerified={() => {
            const run = retry;
            setRetry(null);
            run();
          }}
        />
      )}
    </section>
  );
}
