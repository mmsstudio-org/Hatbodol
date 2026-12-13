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

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { num, useLang, useT2 } from "@/lib/i18n";
import { Btn, Icon, Switch, SkeletonForm } from "@/components/ui";
import { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";
import {
  STORAGE_PROVIDER_TYPES,
  type StorageProviderType,
} from "@/lib/storage-provider-types";

interface ProviderRow {
  id: string;
  label: string;
  type: StorageProviderType;
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl: string;
  capacityGb: number;
  active: boolean;
  deletedAt: string | null;
  fileCount: number;
  usedBytes: number;
  daysLeft?: number;
}

const MAX_PROVIDERS = 10;
const inputCls =
  "w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent";
const labelCls = "text-[13px] font-medium";

function humanSize(bytes: number, lang: "bn" | "en"): string {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = Math.max(0, bytes);
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  const text =
    unit === 0
      ? String(Math.round(value))
      : value >= 100
        ? value.toFixed(0)
        : value >= 10
          ? value.toFixed(1)
          : value.toFixed(2);
  return `${num(text, lang)} ${units[unit]}`;
}

export default function StorageProvidersEditor({
  onNeedTwoFactor,
}: {
  onNeedTwoFactor: (retry: () => void) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const [providers, setProviders] = useState<ProviderRow[]>([]);
  const [trash, setTrash] = useState<ProviderRow[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [trashDays, setTrashDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, string>>({});
  const [warn, setWarn] = useState<{
    kind: "delete" | "purge";
    provider: ProviderRow;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/settings/storage-providers")
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then(
        (d: {
          providers: ProviderRow[];
          trash: ProviderRow[];
          trashDays: number;
          isSuperAdmin: boolean;
        }) => {
          if (cancelled) return;
          setProviders(d.providers);
          setTrash(d.trash);
          setSavedIds(new Set(d.providers.map((p) => p.id)));
          setTrashDays(d.trashDays);
          setIsSuperAdmin(d.isSuperAdmin);
          setLoading(false);
        },
      )
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setField = <K extends keyof ProviderRow>(
    id: string,
    field: K,
    value: ProviderRow[K],
  ) => {
    setProviders((list) =>
      list.map((p) => (p.id === id ? { ...p, [field]: value } : p)),
    );
  };

  const setActive = (id: string, on: boolean) => {
    setProviders((list) =>
      list.map((p) => ({
        ...p,
        // Turning one on turns the rest off. Turning the active
        // one off is ignored: exactly one stays active.
        active: on ? p.id === id : p.active,
      })),
    );
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= providers.length) return;
    const next = [...providers];
    const tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
    setProviders(next);
  };

  const add = () => {
    if (providers.length >= MAX_PROVIDERS) return;
    setProviders((list) => [
      ...list,
      {
        id: crypto.randomUUID(),
        label: "",
        type: "r2",
        endpoint: "",
        region: "auto",
        bucket: "",
        accessKeyId: "",
        secretAccessKey: "",
        publicBaseUrl: "",
        capacityGb: 0,
        active: list.length === 0,
        deletedAt: null,
        fileCount: 0,
        usedBytes: 0,
      },
    ]);
  };

  const save = () => {
    setSaving(true);
    fetch("/api/admin/settings/storage-providers", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ providers }),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          onNeedTwoFactor(() => save());
          return;
        }
        const d = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "save failed");
        setSavedIds(new Set(providers.map((p) => p.id)));
        toast.success(x("স্টোরেজ সংরক্ষিত", "Storage saved"));
      })
      .catch((e: unknown) =>
        toast.error(
          e instanceof Error
            ? e.message
            : x("সংরক্ষণ হয়নি। আবার চেষ্টা করুন।", "Save failed. Try again."),
        ),
      )
      .finally(() => setSaving(false));
  };

  const test = (p: ProviderRow) => {
    setBusy((b) => ({ ...b, [p.id]: "test" }));
    fetch("/api/admin/settings/storage-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft: p }),
    })
      .then(async (res) => {
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          message?: string;
        } | null;
        setResults((r) => ({
          ...r,
          [p.id]:
            d?.message ??
            (d?.ok
              ? x("সংযোগ ঠিক আছে", "Connection OK")
              : x("সংযোগ হয়নি", "Connection failed")),
        }));
      })
      .catch(() =>
        setResults((r) => ({
          ...r,
          [p.id]: x("পরীক্ষা হয়নি। আবার চেষ্টা করুন।", "Test failed. Try again."),
        })),
      )
      .finally(() =>
        setBusy((b) => {
          const next = { ...b };
          delete next[p.id];
          return next;
        }),
      );
  };

  const realUsage = (p: ProviderRow) => {
    setBusy((b) => ({ ...b, [p.id]: "usage" }));
    fetch("/api/admin/settings/storage-usage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ providerId: p.id }),
    })
      .then(async (res) => {
        const d = (await res.json().catch(() => null)) as {
          ok?: boolean;
          objectCount?: number;
          totalBytes?: number;
          truncated?: boolean;
          error?: string;
        } | null;
        if (!res.ok || !d?.ok) {
          throw new Error(d?.error ?? "usage failed");
        }
        setResults((r) => ({
          ...r,
          [p.id]: x(
            `বাকেটে আসলে ${num(d.objectCount ?? 0, lang)}টি ফাইল, ${humanSize(d.totalBytes ?? 0, lang)}${d.truncated ? " (আংশিক হিসাব)" : ""}`,
            `Bucket really holds ${d.objectCount ?? 0} files, ${humanSize(d.totalBytes ?? 0, lang)}${d.truncated ? " (partial count)" : ""}`,
          ),
        }));
      })
      .catch((e: unknown) =>
        setResults((r) => ({
          ...r,
          [p.id]:
            e instanceof Error
              ? e.message
              : x("ব্যবহার দেখা যায়নি।", "Could not read usage."),
        })),
      )
      .finally(() =>
        setBusy((b) => {
          const next = { ...b };
          delete next[p.id];
          return next;
        }),
      );
  };

  /** Delete / restore / purge through the API, with the 2FA modal
   *  retry. Local state is updated in place so unsaved edits on
   *  other cards survive. */
  const providerAction = (
    action: "delete" | "restore" | "purge",
    p: ProviderRow,
  ) => {
    setBusy((b) => ({ ...b, [p.id]: action }));
    fetch(`/api/admin/settings/storage-providers/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id }),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          onNeedTwoFactor(() => providerAction(action, p));
          return;
        }
        const d = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "action failed");
        setWarn(null);
        if (action === "delete") {
          setProviders((list) => list.filter((q) => q.id !== p.id));
          setTrash((list) => [
            {
              ...p,
              active: false,
              deletedAt: new Date().toISOString(),
              daysLeft: trashDays,
            },
            ...list,
          ]);
          toast.success(
            x(
              "প্রোভাইডার ট্র্যাশে গেছে। ৩০ দিনের মধ্যে ফেরত আনা যাবে।",
              "Provider moved to trash. It can be restored within 30 days.",
            ),
          );
        } else if (action === "restore") {
          setTrash((list) => list.filter((q) => q.id !== p.id));
          setProviders((list) => [
            ...list,
            { ...p, active: false, deletedAt: null, daysLeft: undefined },
          ]);
          setSavedIds((ids) => new Set(ids).add(p.id));
          toast.success(x("প্রোভাইডার ফেরত এসেছে", "Provider restored"));
        } else {
          setTrash((list) => list.filter((q) => q.id !== p.id));
          toast.success(
            x("প্রোভাইডার স্থায়ীভাবে মুছে গেছে", "Provider permanently deleted"),
          );
        }
      })
      .catch((e: unknown) =>
        toast.error(
          e instanceof Error
            ? e.message
            : x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."),
        ),
      )
      .finally(() =>
        setBusy((b) => {
          const next = { ...b };
          delete next[p.id];
          return next;
        }),
      );
  };

  const secretField = (
    p: ProviderRow,
    field: "accessKeyId" | "secretAccessKey",
    labelBn: string,
    labelEn: string,
  ) => {
    const shown = showSecrets[`${p.id}:${field}`] ?? false;
    const value = p[field];
    return (
      <label className="grid gap-1">
        <span className={labelCls}>{x(labelBn, labelEn)}</span>
        <span className="flex gap-2 items-center">
          <input
            value={value}
            type={shown ? "text" : "password"}
            autoComplete="off"
            placeholder={
              value ? undefined : x("এখনো সেট করা হয়নি", "Not set yet")
            }
            onChange={(e) => setField(p.id, field, e.target.value)}
            className="flex-1 min-w-0 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          <button
            type="button"
            aria-label={shown ? x("লুকান", "Hide value") : x("দেখুন", "Show value")}
            onClick={() =>
              setShowSecrets((s) => ({
                ...s,
                [`${p.id}:${field}`]: !shown,
              }))
            }
            className="w-11 h-11 shrink-0 grid place-items-center rounded-lg border border-line bg-surface hover:bg-surface2 cursor-pointer"
          >
            <Icon n={shown ? "EyeOff" : "Eye"} s={18} />
          </button>
        </span>
      </label>
    );
  };

  const usageBar = (p: ProviderRow) => {
    const capacityBytes = p.capacityGb * 1_000_000_000;
    const pct =
      capacityBytes > 0
        ? Math.min(100, (p.usedBytes / capacityBytes) * 100)
        : 0;
    const leftBytes = Math.max(0, capacityBytes - p.usedBytes);
    return (
      <div className="grid gap-1">
        <div className="h-2 rounded-full bg-line overflow-hidden">
          <div
            className={`h-full rounded-full ${pct >= 90 ? "bg-bad" : "bg-accent"}`}
            style={{ width: `${capacityBytes > 0 ? Math.max(pct, p.usedBytes > 0 ? 2 : 0) : 0}%` }}
          />
        </div>
        <span className="text-[12px] text-muted">
          {capacityBytes > 0
            ? x(
                `${humanSize(p.usedBytes, lang)} ব্যবহৃত / ${num(p.capacityGb, lang)} GB, ${humanSize(leftBytes, lang)} বাকি · ${num(p.fileCount, lang)}টি ফাইল (ডাটাবেস অনুযায়ী)`,
                `${humanSize(p.usedBytes, lang)} used of ${p.capacityGb} GB, ${humanSize(leftBytes, lang)} left · ${p.fileCount} files (database-tracked)`,
              )
            : x(
                `${humanSize(p.usedBytes, lang)} ব্যবহৃত · ${num(p.fileCount, lang)}টি ফাইল (ডাটাবেস অনুযায়ী, ধারণক্ষমতা সেট করা হয়নি)`,
                `${humanSize(p.usedBytes, lang)} used · ${p.fileCount} files (database-tracked, no capacity set)`,
              )}
        </span>
      </div>
    );
  };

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
        <div
          key={p.id}
          className="rounded-lg border border-line bg-surface2 p-3 grid gap-2.5"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="flex items-center gap-2">
              <span className="text-[14px] font-semibold">
                {p.label || x(`প্রোভাইডার ${num(i + 1, lang)}`, `Provider ${i + 1}`)}
              </span>
              {p.active && (
                <span className="px-2 py-0.5 rounded-full bg-accent text-accent-c text-[11px] font-semibold">
                  {x("সক্রিয়", "Active")}
                </span>
              )}
            </span>
            <span className="flex items-center gap-0.5">
              <button
                type="button"
                aria-label={x("উপরে", "Move up")}
                disabled={i === 0}
                onClick={() => move(i, -1)}
                className="w-8 h-8 grid place-items-center rounded-[6px] hover:bg-surface disabled:opacity-40 cursor-pointer"
              >
                <Icon n="ChevronUp" s={16} />
              </button>
              <button
                type="button"
                aria-label={x("নিচে", "Move down")}
                disabled={i === providers.length - 1}
                onClick={() => move(i, 1)}
                className="w-8 h-8 grid place-items-center rounded-[6px] hover:bg-surface disabled:opacity-40 cursor-pointer"
              >
                <Icon n="ChevronDown" s={16} />
              </button>
              {isSuperAdmin && savedIds.has(p.id) && (
                <button
                  type="button"
                  aria-label={x("মুছে ফেলুন", "Delete provider")}
                  disabled={p.active || busy[p.id] === "delete"}
                  title={
                    p.active
                      ? x(
                          "সক্রিয় প্রোভাইডার মুছা যাবে না। আগে অন্য একটা সক্রিয় করুন।",
                          "The active provider cannot be deleted. Activate another provider first.",
                        )
                      : undefined
                  }
                  onClick={() => setWarn({ kind: "delete", provider: p })}
                  className="w-8 h-8 grid place-items-center rounded-[6px] text-bad hover:bg-surface disabled:opacity-40 cursor-pointer"
                >
                  <Icon n="Trash2" s={16} />
                </button>
              )}
              {!savedIds.has(p.id) && (
                <button
                  type="button"
                  aria-label={x("বাদ দিন", "Remove unsaved provider")}
                  onClick={() =>
                    setProviders((list) => list.filter((q) => q.id !== p.id))
                  }
                  className="w-8 h-8 grid place-items-center rounded-[6px] text-bad hover:bg-surface cursor-pointer"
                >
                  <Icon n="X" s={16} />
                </button>
              )}
            </span>
          </div>

          {p.active && isSuperAdmin && savedIds.has(p.id) && (
            <p className="text-[12px] text-muted">
              {x(
                "সক্রিয় প্রোভাইডার মুছা যাবে না। মুছতে হলে আগে অন্য একটা প্রোভাইডার সক্রিয় করুন।",
                "The active provider cannot be deleted. To delete it, activate another provider first.",
              )}
            </p>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="text-[14px] font-medium">
              {x("নতুন আপলোডের জন্য সক্রিয়", "Active for new uploads")}
            </span>
            <Switch on={p.active} onChange={(v) => setActive(p.id, v)} />
          </div>

          {usageBar(p)}

          <label className="grid gap-1">
            <span className={labelCls}>{x("নাম", "Label")}</span>
            <input
              value={p.label}
              maxLength={80}
              onChange={(e) => setField(p.id, "label", e.target.value)}
              placeholder="Cloudflare R2 (main)"
              className={inputCls}
            />
          </label>
          <label className="grid gap-1">
            <span className={labelCls}>{x("ধরন", "Type")}</span>
            <select
              value={p.type}
              onChange={(e) =>
                setField(p.id, "type", e.target.value as StorageProviderType)
              }
              className={inputCls}
            >
              {STORAGE_PROVIDER_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {x(t.labelBn, t.labelEn)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1">
            <span className={labelCls}>{x("এন্ডপয়েন্ট", "Endpoint")}</span>
            <input
              value={p.endpoint}
              maxLength={300}
              onChange={(e) => setField(p.id, "endpoint", e.target.value)}
              placeholder="https://…"
              className={inputCls}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1">
              <span className={labelCls}>{x("রিজিয়ন", "Region")}</span>
              <input
                value={p.region}
                maxLength={40}
                onChange={(e) => setField(p.id, "region", e.target.value)}
                placeholder="auto"
                className={inputCls}
              />
            </label>
            <label className="grid gap-1">
              <span className={labelCls}>{x("বাকেট", "Bucket")}</span>
              <input
                value={p.bucket}
                maxLength={63}
                onChange={(e) => setField(p.id, "bucket", e.target.value)}
                placeholder="hatbodol"
                className={inputCls}
              />
            </label>
          </div>
          {secretField(p, "accessKeyId", "অ্যাক্সেস কী আইডি", "Access key ID")}
          {secretField(p, "secretAccessKey", "সিক্রেট অ্যাক্সেস কী", "Secret access key")}
          <label className="grid gap-1">
            <span className={labelCls}>
              {x("পাবলিক বেস URL", "Public base URL")}
            </span>
            <input
              value={p.publicBaseUrl}
              maxLength={300}
              onChange={(e) =>
                setField(p.id, "publicBaseUrl", e.target.value)
              }
              placeholder="https://files.example.com"
              className={inputCls}
            />
          </label>
          <label className="grid gap-1">
            <span className={labelCls}>
              {x("ধারণক্ষমতা (GB)", "Capacity (GB)")}
            </span>
            <input
              value={p.capacityGb || ""}
              type="number"
              min={0}
              onChange={(e) =>
                setField(p.id, "capacityGb", Number(e.target.value) || 0)
              }
              placeholder="10"
              className={inputCls}
            />
          </label>

          <div className="flex items-center gap-2 flex-wrap">
            <Btn
              v="secondary"
              size="sm"
              icon="Wifi"
              st={busy[p.id] ? "disabled" : "default"}
              onClick={() => test(p)}
            >
              {busy[p.id] === "test"
                ? x("পরীক্ষা চলছে…", "Testing…")
                : x("সংযোগ পরীক্ষা", "Test connection")}
            </Btn>
            {savedIds.has(p.id) && (
              <Btn
                v="secondary"
                size="sm"
                icon="Boxes"
                st={busy[p.id] ? "disabled" : "default"}
                onClick={() => realUsage(p)}
              >
                {busy[p.id] === "usage"
                  ? x("দেখা হচ্ছে…", "Checking…")
                  : x("আসল ব্যবহার দেখুন", "Check real usage")}
              </Btn>
            )}
          </div>
          {results[p.id] && (
            <span className="text-[13px] text-muted break-words">
              {results[p.id]}
            </span>
          )}
        </div>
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

      <Btn
        size="sm"
        st={saving ? "disabled" : "default"}
        onClick={save}
      >
        {saving
          ? x("সংরক্ষণ হচ্ছে…", "Saving…")
          : x("স্টোরেজ প্রোভাইডার সংরক্ষণ করুন", "Save storage providers")}
      </Btn>

      {trash.length > 0 && (
        <div className="grid gap-2 mt-2">
          <span className="text-[14px] font-semibold">
            {x("ট্র্যাশ", "Trash")}
          </span>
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
        </div>
      )}

      {warn && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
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
