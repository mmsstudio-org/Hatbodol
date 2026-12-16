"use client";

// HatBodol — profile settings card. Split out of
// SettingsSections.tsx; behaviour unchanged.

import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { logoutToHome } from "@/lib/logout";
import { useT2 } from "@/lib/i18n";
import { AnimatedOverlay, Btn, Icon } from "@/components/ui";
import { StatusMsg, type Status } from "./settings-shared";

/* ---------- Danger zone ---------- */

const DELETE_ERRORS: Record<string, [string, string]> = {
  super_admin: [
    "সুপার অ্যাডমিন অ্যাকাউন্ট এখান থেকে মোছা যাবে না। আগে অন্য কাউকে সুপার অ্যাডমিন করুন।",
    "A Super Admin account cannot be deleted here. Make someone else Super Admin first.",
  ],
  totp_required: [
    "2FA কোড ঠিক নয়। অ্যাপের ৬ সংখ্যার কোড দিয়ে আবার চেষ্টা করুন।",
    "The 2FA code is not valid. Try again with the 6-digit code from your app.",
  ],
  confirm_text_required: [
    "নিশ্চিত করতে DELETE লিখুন।",
    "Type DELETE to confirm.",
  ],
  has_blog_posts: [
    "আপনার লেখা ব্লগ পোস্ট আছে। অ্যাকাউন্ট মোছার আগে সেগুলো অন্য লেখকের নামে দিন বা মুছে ফেলুন।",
    "You have blog posts. Reassign or remove them before deleting the account.",
  ],
};

export function DangerZoneCard() {
  const x = useT2();
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [graceDays, setGraceDays] = useState(7);
  const [msg, setMsg] = useState<Status>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/profile", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmText, totpCode }),
      });
      const data = (await res.json().catch(() => null)) as {
        code?: string;
      } | null;
      if (!res.ok) throw new Error(data?.code ?? "failed");
      return data;
    },
    onSuccess: () => {
      setOpen(false);
      void logoutToHome();
    },
    onError: (e) => {
      if (e.message !== "totp_required" && e.message !== "confirm_text_required")
        setOpen(false);
      const pair = DELETE_ERRORS[e.message];
      setMsg({
        ok: false,
        text: pair
          ? x(pair[0], pair[1])
          : x(
              "অ্যাকাউন্ট মোছা যায়নি। আবার চেষ্টা করুন।",
              "The account could not be deleted. Try again.",
            ),
      });
    },
  });

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deleteMutation.isPending) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, deleteMutation.isPending]);

  return (
    <section
      className="bg-surface border border-bad-b rounded-lg p-4 grid gap-3"
      aria-labelledby="settings-danger"
    >
      <h3 id="settings-danger" className="font-bold text-bad">
        {x("বিপজ্জনক এলাকা", "Danger zone")}
      </h3>
      <p className="text-[13px] text-muted">
        {x(
          `অ্যাকাউন্ট মোছার অনুরোধের পর ${graceDays} দিন অপেক্ষা করে স্থায়ীভাবে মোছা হবে। এই সময়ে লগইন করে ফিরিয়ে আনা যাবে, লিস্টিংগুলো তখন লুকানো থাকবে।`,
          `After a deletion request the account is permanently purged ${graceDays} day(s) later. Signing in during that period lets you restore it; listings stay hidden meanwhile.`,
        )}
      </p>
      <div>
        <Btn
          v="danger"
          icon="Trash2"
          onClick={() => {
            setMsg(null);
            setConfirmText("");
            setTotpCode("");
            setOpen(true);
            void fetch("/api/profile/deletion-status")
              .then((r) => (r.ok ? r.json() : null))
              .then((d) => {
                if (d) {
                  setTotpEnabled(Boolean(d.totpEnabled));
                  if (typeof d.graceDays === "number") setGraceDays(d.graceDays);
                }
              })
              .catch(() => undefined);
          }}
        >
          {x("অ্যাকাউন্ট মুছুন", "Delete account")}
        </Btn>
      </div>
      <StatusMsg msg={msg} />

      {open && (
        <AnimatedOverlay
          onClose={() => {
            if (!deleteMutation.isPending) setOpen(false);
          }}
          closeLabel={x("বন্ধ", "Close")}
          panelClassName="w-full sm:w-[28rem] bg-surface border border-line rounded-xl shadow-xl p-5 grid gap-4"
        >
          {(requestClose) => (
            <>
            <h4
              id="delete-account-title"
              className="font-serif font-bold text-[18px] flex items-center gap-2"
            >
              <Icon n="TriangleAlert" s={20} c="text-bad" />
              {x("অ্যাকাউন্ট মুছে ফেলবেন?", "Delete your account?")}
            </h4>
            <p className="text-[14px] text-muted">
              {x(
                `আপনি লগআউট হয়ে যাবেন এবং লিস্টিংগুলো লুকিয়ে যাবে। ${graceDays} দিনের মধ্যে লগইন করলে অ্যাকাউন্ট ফিরিয়ে আনা যাবে, তারপর সবকিছু স্থায়ীভাবে মুছে যাবে।`,
                `You will be signed out and your listings hidden. Sign in within ${graceDays} day(s) to restore the account; after that everything is permanently deleted.`,
              )}
            </p>
            <label className="grid gap-1 text-[13px] font-semibold">
              {x("নিশ্চিত করতে DELETE লিখুন", "Type DELETE to confirm")}
              <input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                autoComplete="off"
                className="h-11 rounded-[6px] border border-line bg-surface px-3 font-normal"
                placeholder="DELETE"
              />
            </label>
            {totpEnabled && (
              <label className="grid gap-1 text-[13px] font-semibold">
                {x("2FA কোড", "2FA code")}
                <input
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  className="h-11 rounded-[6px] border border-line bg-surface px-3 font-normal"
                  placeholder="123456"
                />
              </label>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <button
                ref={cancelRef}
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => requestClose()}
                className="inline-flex items-center h-11 px-4 rounded-[6px] border border-line font-semibold hover:bg-surface2 cursor-pointer disabled:opacity-60"
              >
                {x("ক্যানসেল", "Cancel")}
              </button>
              <Btn
                v="danger"
                icon="Trash2"
                st={deleteMutation.isPending || confirmText !== "DELETE" || (totpEnabled && totpCode.length !== 6) ? "disabled" : "default"}
                onClick={() => deleteMutation.mutate()}
              >
                {deleteMutation.isPending
                  ? x("অনুরোধ পাঠানো হচ্ছে…", "Requesting…")
                  : x("হ্যাঁ, মুছে ফেলুন", "Yes, delete it")}
              </Btn>
            </div>
            </>
          )}
        </AnimatedOverlay>
      )}
    </section>
  );
}
