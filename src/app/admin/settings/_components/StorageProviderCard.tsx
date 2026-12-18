"use client";

// HatBadal — one storage provider card, with its secret fields
// and usage bar. Split out of StorageProvidersEditor.tsx;
// behaviour unchanged.

import { useState } from "react";
import { num } from "@/lib/i18n";
import { Btn, Icon } from "@/components/ui";
import {
  STORAGE_PROVIDER_TYPES,
  type StorageProviderType,
} from "@/lib/storage-provider-types";
import {
  humanSize,
  inputCls,
  labelCls,
  type ProviderRow,
} from "./storage-shared";
import type { StorageProvidersState } from "./useStorageProviders";

function SecretField({
  state,
  p,
  field,
  labelBn,
  labelEn,
}: {
  state: StorageProvidersState;
  p: ProviderRow;
  field: "accessKeyId" | "secretAccessKey";
  labelBn: string;
  labelEn: string;
}) {
  const { x, showSecrets, setShowSecrets, setField } = state;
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
}

function UsageBar({
  state,
  p,
}: {
  state: StorageProvidersState;
  p: ProviderRow;
}) {
  const { x, lang } = state;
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
}

export default function StorageProviderCard({
  state,
  p,
  i,
}: {
  state: StorageProvidersState;
  p: ProviderRow;
  i: number;
}) {
  const {
    x, lang, providers, setProviders, savedIds, isSuperAdmin, busy, results, setWarn,
    setField, move, test, realUsage,
  } = state;
  // Existing providers start collapsed so the card stays short;
  // a newly added (unsaved) provider starts open to be filled in.
  const [expanded, setExpanded] = useState(() => !savedIds.has(p.id));
  return (
        <div
          key={p.id}
          className="rounded-lg border border-line bg-surface2 p-3 grid gap-2.5"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              aria-expanded={expanded}
              aria-label={
                expanded
                  ? x("প্রোভাইডারের বিবরণ বন্ধ করুন", "Collapse provider details")
                  : x("প্রোভাইডারের বিবরণ খুলুন", "Expand provider details")
              }
              onClick={() => setExpanded((v) => !v)}
              className="flex items-center gap-2 min-h-11 text-left cursor-pointer"
            >
              <Icon
                n="ChevronDown"
                s={16}
                c={`text-muted transition-transform ${expanded ? "" : "-rotate-90"}`}
              />
              <span className="text-[14px] font-semibold">
                {p.label || x(`প্রোভাইডার ${num(i + 1, lang)}`, `Provider ${i + 1}`)}
              </span>
              {p.active && (
                <span className="px-2 py-0.5 rounded-full bg-accent text-accent-c text-[11px] font-semibold">
                  {x("সক্রিয়", "Active")}
                </span>
              )}
              {!expanded && p.bucket && (
                <span className="text-[12px] text-muted break-all">{p.bucket}</span>
              )}
            </button>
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
                          "সক্রিয় প্রোভাইডার মুছা যাবে না। আগে উপরের ড্রপডাউন থেকে অন্য একটা সক্রিয় করুন।",
                          "The active provider cannot be deleted. Choose another in the Active storage dropdown above first.",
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

          {expanded && (
          <>
          {p.active && isSuperAdmin && savedIds.has(p.id) && (
            <p className="text-[12px] text-muted">
              {x(
                "সক্রিয় প্রোভাইডার মুছা যাবে না। মুছতে হলে আগে উপরের ড্রপডাউন থেকে অন্য একটা প্রোভাইডার সক্রিয় করুন।",
                "The active provider cannot be deleted. To delete it, choose another provider in the Active storage dropdown above first.",
              )}
            </p>
          )}

          <UsageBar state={state} p={p} />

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
                placeholder="hatbadal"
                className={inputCls}
              />
            </label>
          </div>
          <SecretField state={state} p={p} field="accessKeyId" labelBn="অ্যাক্সেস কী আইডি" labelEn="Access key ID" />
          <SecretField state={state} p={p} field="secretAccessKey" labelBn="সিক্রেট অ্যাক্সেস কী" labelEn="Secret access key" />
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
          </>
          )}
        </div>
  );
}
