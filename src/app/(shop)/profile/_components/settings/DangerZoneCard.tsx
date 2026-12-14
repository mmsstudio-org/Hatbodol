"use client";

// HatBodol — profile settings card. Split out of
// SettingsSections.tsx; behaviour unchanged.

import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { logoutToHome } from "@/lib/logout";
import { useT2 } from "@/lib/i18n";
import { Btn, Icon } from "@/components/ui";
import { StatusMsg, type Status } from "./settings-shared";

/* ---------- Danger zone ---------- */

const DELETE_ERRORS: Record<string, [string, string]> = {
  super_admin: [
    "সুপার অ্যাডমিন অ্যাকাউন্ট এখান থেকে মোছা যাবে না। আগে অন্য কাউকে সুপার অ্যাডমিন করুন।",
    "A Super Admin account cannot be deleted here. Make someone else Super Admin first.",
  ],
  has_blog_posts: [
    "আপনার লেখা ব্লগ পোস্ট আছে। অ্যাকাউন্ট মোছার আগে সেগুলো অন্য লেখকের নামে দিন বা মুছে ফেলুন।",
    "You have blog posts. Reassign or remove them before deleting the account.",
  ],
};

export function DangerZoneCard() {
  const x = useT2();
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<Status>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/profile", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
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
          "অ্যাকাউন্ট মুছলে আপনার বিজ্ঞাপন, প্রস্তাব ও প্রিয় তালিকা স্থায়ীভাবে মুছে যাবে। এটি ফেরানো যাবে না।",
          "Deleting your account permanently removes your listings, proposals and favorites. This cannot be undone.",
        )}
      </p>
      <div>
        <Btn
          v="danger"
          icon="Trash2"
          onClick={() => {
            setMsg(null);
            setOpen(true);
          }}
        >
          {x("অ্যাকাউন্ট মুছুন", "Delete account")}
        </Btn>
      </div>
      <StatusMsg msg={msg} />

      {open && (
        <div role="dialog" aria-modal="true" className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            disabled={deleteMutation.isPending}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/50 cursor-default"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            className="relative w-full sm:w-[28rem] bg-surface border border-line rounded-xl shadow-xl p-5 grid gap-4"
          >
            <h4
              id="delete-account-title"
              className="font-serif font-bold text-[18px] flex items-center gap-2"
            >
              <Icon n="TriangleAlert" s={20} c="text-bad" />
              {x("অ্যাকাউন্ট মুছে ফেলবেন?", "Delete your account?")}
            </h4>
            <p className="text-[14px] text-muted">
              {x(
                "আপনার সব বিজ্ঞাপন, প্রস্তাব, প্রিয় তালিকা ও নোটিফিকেশন স্থায়ীভাবে মুছে যাবে এবং আপনি লগআউট হয়ে যাবেন। এটি ফেরানো যাবে না।",
                "All your listings, proposals, favorites and notifications will be permanently deleted and you will be signed out. This cannot be undone.",
              )}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                ref={cancelRef}
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => setOpen(false)}
                className="inline-flex items-center h-11 px-4 rounded-[6px] border border-line font-semibold hover:bg-surface2 cursor-pointer disabled:opacity-60"
              >
                {x("বাতিল", "Cancel")}
              </button>
              <Btn
                v="danger"
                icon="Trash2"
                st={deleteMutation.isPending ? "disabled" : "default"}
                onClick={() => deleteMutation.mutate()}
              >
                {deleteMutation.isPending
                  ? x("মোছা হচ্ছে…", "Deleting…")
                  : x("হ্যাঁ, মুছে ফেলুন", "Yes, delete it")}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
