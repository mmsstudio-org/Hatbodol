// HatBodol — storage providers editor (Site Settings > Storage).
// A dynamic list of S3-compatible buckets (Cloudflare R2, Neon
// Storage, AWS S3, other S3-compatible). Exactly one is active for
// new uploads; switching affects only new uploads. Each card shows
// DB-tracked usage against its capacity, a per-provider connection
// test, and an on-demand real-usage check against the bucket.
// Deleting a provider is Super Admin only and goes to a 30-day
// trash (warning modal first); the active provider cannot be
// deleted. Saving and delete/restore/purge are sensitive actions:
// when the 2FA window has expired the parent shows the TOTP modal
// and retries the same action.


"use client";

import { num } from "@/lib/i18n";
import { Btn, Icon, SkeletonForm } from "@/components/ui";
import { MAX_PROVIDERS } from "./storage-shared";
import { useStorageProviders } from "./useStorageProviders";
import StorageProviderCard from "./StorageProviderCard";

export default function StorageProvidersEditor({
  onNeedTwoFactor,
}: {
  onNeedTwoFactor: (retry: () => void) => void;
}) {
  const state = useStorageProviders(onNeedTwoFactor);
  const {
    x, lang, providers, trash, isSuperAdmin, trashDays, loading, saving, busy, warn,
    dirty, setWarn, add, save, setActive, providerAction,
  } = state;
  const activeId = providers.find((p) => p.active)?.id ?? "";

  if (loading) {
    return (
<div className="grid gap-3">
        <SkeletonForm fields={5} label={x("স্টোরেজ প্রোভাইডার লোড হচ্ছে", "Loading storage providers")} />
        <SkeletonForm fields={3} label={x("স্টোরেজ প্রোভাইডার লোড হচ্ছে", "Loading storage providers")} />
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2">
        <label
          htmlFor="active-storage-provider"
          className="shrink-0 text-[13.5px] font-medium"
        >
          {x("সক্রিয় স্টোরেজ", "Active storage")}
        </label>
        <select
          id="active-storage-provider"
          value={activeId}
          disabled={providers.length === 0}
          onChange={(event) => setActive(event.target.value)}
          className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-surface px-2.5 text-[14px] outline-none focus:border-accent disabled:opacity-50"
        >
          {providers.length === 0 ? (
            <option value="">
              {x("কোনো প্রোভাইডার নেই", "No provider yet")}
            </option>
          ) : (
            <>
              {!activeId && (
                <option value="" disabled>
                  {x(
                    "সক্রিয় প্রোভাইডার বেছে নিন",
                    "Choose the active provider",
                  )}
                </option>
              )}
              {providers.map((p, i) => (
                <option key={p.id} value={p.id}>
                  {p.label
                    ? p.bucket
                      ? `${p.label} (${p.bucket})`
                      : p.label
                    : p.bucket ||
                      x(
                        `প্রোভাইডার ${num(i + 1, lang)}`,
                        `Provider ${i + 1}`,
                      )}
                </option>
              ))}
            </>
          )}
        </select>
      </div>

      <p className="text-[12.5px] text-muted">
        {x(
          "একটাই প্রোভাইডার সক্রিয় থাকে, নতুন আপলোড সেখানেই যাবে। বাকেট ভরে গেলে নতুন প্রোভাইডার যোগ করে সক্রিয় করে দিন; পুরনো ফাইল পুরনো বাকেটেই থাকবে আর মুছলে সেখান থেকেই মুছবে।",
          "One provider is active and takes new uploads. When a bucket fills up, add another provider and activate it; old files stay in the old bucket and are deleted from there.",
        )}
      </p>

      {providers.length === 0 && (
        <p className="text-[14px] text-muted">
          {x(
            "এখনো কোনো স্টোরেজ প্রোভাইডার নেই। নিচে একটা যোগ করুন।",
            "No storage provider yet. Add one below.",
          )}
        </p>
      )}

      {providers.map((p, i) => (
        <StorageProviderCard key={p.id} state={state} p={p} i={i} />
      ))}

      <button
        type="button"
        disabled={providers.length >= MAX_PROVIDERS}
        onClick={add}
        className="h-11 px-3 rounded-lg border border-dashed border-line bg-surface inline-flex items-center justify-center gap-2 text-[14px] font-medium hover:border-accent disabled:opacity-45 cursor-pointer"
      >
        <Icon n="Plus" s={16} />
        {x("প্রোভাইডার যোগ করুন", "Add a provider")}
      </button>

      <div className="flex items-center gap-2 flex-wrap">
        <Btn
          size="sm"
          st={saving ? "disabled" : "default"}
          onClick={save}
        >
          {saving
            ? x("সংরক্ষণ হচ্ছে…", "Saving…")
            : x("স্টোরেজ প্রোভাইডার সংরক্ষণ করুন", "Save storage providers")}
        </Btn>
        {dirty && (
          <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted">
            <span className="h-2 w-2 rounded-full bg-current opacity-80" />
            {x("সংরক্ষণ হয়নি", "Unsaved changes")}
          </span>
        )}
      </div>

      <div className="grid gap-2 mt-2">
        <span className="text-[14px] font-semibold">
          {x(
            `ট্র্যাশ (${num(trash.length, lang)})`,
            `Trash (${trash.length})`,
          )}
        </span>
        {trash.length === 0 ? (
          <p className="text-[12.5px] text-muted">
            {x(
              `ট্র্যাশ খালি। মুছে ফেলা প্রোভাইডার ${num(trashDays, lang)} দিন এখানে থাকবে, তারপর স্থায়ীভাবে মুছে যাবে।`,
              `Trash is empty. Deleted providers stay here for ${trashDays} days, then are purged permanently.`,
            )}
          </p>
        ) : (
          <>
            <p className="text-[12px] text-muted">
              {x(
                `মুছে ফেলা প্রোভাইডার ${num(trashDays, lang)} দিন ট্র্যাশে থাকে, তারপর স্থায়ীভাবে মুছে যায়। ট্র্যাশে থাকলে নতুন আপলোড যাবে না, আর ওই বাকেটের ফাইল প্যানেল থেকে মুছাও যাবে না।`,
                `Deleted providers stay in trash for ${trashDays} days, then are purged permanently. While in trash they receive no uploads and their files cannot be deleted from the panel.`,
              )}
            </p>
            {trash.map((p) => (
              <div
                key={p.id}
                className="rounded-lg border border-line bg-surface p-3 grid gap-2 opacity-80"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[14px] font-semibold">{p.label}</span>
                  <span className="text-[12px] text-muted">
                    {x(
                      `${num(p.daysLeft ?? trashDays, lang)} দিন বাকি`,
                      `${p.daysLeft ?? trashDays} days left`,
                    )}
                  </span>
                </div>
                <span className="text-[12.5px] text-muted break-all">
                  {p.bucket} ·{" "}
                  {x(
                    `${num(p.fileCount, lang)}টি রেকর্ড করা ফাইল`,
                    `${p.fileCount} recorded files`,
                  )}
                </span>
                {isSuperAdmin && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="RotateCcw"
                      st={busy[p.id] ? "disabled" : "default"}
                      onClick={() => providerAction("restore", p)}
                    >
                      {x("ফেরত আনুন", "Restore")}
                    </Btn>
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Trash2"
                      st={busy[p.id] ? "disabled" : "default"}
                      onClick={() => setWarn({ kind: "purge", provider: p })}
                    >
                      {x("স্থায়ীভাবে মুছুন", "Delete permanently")}
                    </Btn>
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </div>

      {warn && (
        <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setWarn(null)}
          />
          <div className="relative bg-surface border border-line rounded-lg shadow-xl w-full sm:w-[440px] max-h-[calc(100dvh-2rem)] flex flex-col">
            <div className="px-5 py-4 border-b border-line shrink-0">
              <b className="text-[16px]">
                {warn.kind === "delete"
                  ? x("প্রোভাইডার মুছবেন?", "Delete this provider?")
                  : x(
                      "স্থায়ীভাবে মুছে ফেলবেন?",
                      "Permanently delete this provider?",
                    )}
              </b>
            </div>
            <div className="px-5 py-4 grid gap-2 overflow-y-auto text-[14px]">
              <p>
                <b>{warn.provider.label}</b> ({warn.provider.bucket})
              </p>
              <p className="text-muted">
                {warn.kind === "delete"
                  ? x(
                      `এই প্রোভাইডার ট্র্যাশে যাবে। ${num(trashDays, lang)} দিনের মধ্যে ফেরত আনা যাবে, তারপর credentials স্থায়ীভাবে মুছে যাবে।`,
                      `This provider moves to trash. It can be restored within ${trashDays} days, after which its credentials are removed permanently.`,
                    )
                  : x(
                      "credentials এখনই স্থায়ীভাবে মুছে যাবে। এটা আর ফেরত আনা যাবে না।",
                      "Its credentials are removed permanently, right now. This cannot be undone.",
                    )}
              </p>
              <p className="text-muted">
                {x(
                  `এই বাকেটে ${num(warn.provider.fileCount, lang)}টি রেকর্ড করা ফাইল আছে। প্রোভাইডার না থাকলে সেই ফাইলগুলো প্যানেল থেকে আর মুছা যাবে না, আর বাকেটটাই চলে গেলে ওই ফাইলের লিংকগুলো ভেঙে যাবে।`,
                  `${warn.provider.fileCount} recorded files live in this bucket. Without the provider those files can no longer be deleted from the panel, and if the bucket itself goes away their URLs will break.`,
                )}
              </p>
            </div>
            <div className="px-5 py-4 border-t border-line shrink-0 flex gap-2 justify-end">
              <Btn v="secondary" size="sm" onClick={() => setWarn(null)}>
                {x("বাতিল", "Cancel")}
              </Btn>
              <Btn
                size="sm"
                st={busy[warn.provider.id] ? "disabled" : "default"}
                onClick={() =>
                  providerAction(warn.kind, warn.provider)
                }
              >
                {warn.kind === "delete"
                  ? x("ট্র্যাশে পাঠান", "Move to trash")
                  : x("স্থায়ীভাবে মুছুন", "Delete permanently")}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
