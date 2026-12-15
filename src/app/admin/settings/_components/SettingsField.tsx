"use client";

// HatBodol — one admin settings field, rendered by key/type
// (donation methods, meetup points, rich text, webhook URL,
// switch, colour, textarea, secret, upload, number, text).
// Split out of AdminSettings.tsx; behaviour unchanged.

import type { Dispatch, ReactNode, SetStateAction } from "react";
import { validateTelegramSetting } from "@/lib/telegram-validation";
import { Icon, Switch } from "@/components/ui";
import RichTextEditor from "@/app/admin/blog/_components/RichTextEditor";
import DonationMethodsEditor from "./DonationMethodsEditor";
import MeetupPointsEditor from "./MeetupPointsEditor";
import {
  HELP,
  NUMBER_RANGES,
  PLACEHOLDERS,
  fieldLabel,
  type SettingRow,
} from "./settings-labels";
import { TEXTAREA_KEYS } from "./settings-sections";
import {
  COLOR_KEYS,
  isLocalOrPrivateUrl,
  richTextFromStored,
} from "./settings-helpers";

export interface SettingsFieldProps {
  row: SettingRow;
  x: (bn: string, en: string) => string;
  valueOf: (row: SettingRow) => string | number | boolean;
  displayOf: (row: SettingRow) => string;
  labelWithCounter: (row: SettingRow, text: string) => ReactNode;
  maxLengthOf: (key: string) => number | undefined;
  setEdits: Dispatch<
    SetStateAction<Record<string, string | number | boolean>>
  >;
  showSecrets: Record<string, boolean>;
  setShowSecrets: Dispatch<SetStateAction<Record<string, boolean>>>;
  uploadingKey: string | null;
  uploadAsset: (row: SettingRow, file: File) => void;
  soldTimeConflict: () => boolean;
  webhookUrlValue: () => string;
}

export default function SettingsField({
  row,
  x,
  valueOf,
  displayOf,
  labelWithCounter,
  maxLengthOf,
  setEdits,
  showSecrets,
  setShowSecrets,
  uploadingKey,
  uploadAsset,
  soldTimeConflict,
  webhookUrlValue,
}: SettingsFieldProps) {
    const id = `${row.segment}:${row.key}`;
    const v = valueOf(row);
    if (row.key === "donation_payment_methods") {
      return (
        <div key={row.key}>
          <DonationMethodsEditor
            value={String(v)}
            onChange={(json) =>
              setEdits((prev) => ({ ...prev, [id]: json }))
            }
          />
        </div>
      );
    }
    if (row.key === "proposal_meetup_points") {
      return (
        <div key={row.key}>
          <MeetupPointsEditor
            value={String(v)}
            onChange={(json) =>
              setEdits((prev) => ({ ...prev, [id]: json }))
            }
          />
        </div>
      );
    }
    if (row.key === "donation_payment_bn" || row.key === "donation_payment_en") {
      return (
        <div key={row.key} className="grid gap-1">
          <span className="text-[13px] font-medium">
            {fieldLabel(row.key, x)}
          </span>
          <RichTextEditor
            initialContent={richTextFromStored(String(v))}
            onChange={(doc) =>
              setEdits((prev) => ({ ...prev, [id]: JSON.stringify(doc) }))
            }
          />
          <span className="text-[12px] text-muted">
            {x(
              "সাপোর্ট পাতায় এই লেখাটিই দেখাবে।",
              "This text is what the support page shows.",
            )}
          </span>
        </div>
      );
    }
    // Webhook URL: while the stored setting is empty, prefill with
    // the server default (NEXTAUTH_URL + /api/telegram/webhook) so
    // the admin can press "Set webhook" without typing anything.
    // The prefill is display-only: nothing is saved until the admin
    // edits the field or presses "Set webhook".
    if (row.key === "telegram_webhook_url") {
      const shown = webhookUrlValue();
      return (
        <label key={row.key} id={`field-${row.segment}:${row.key}`} className="grid gap-1">
          {labelWithCounter(row, shown)}
          <input
            value={shown}
            maxLength={maxLengthOf(row.key)}
            onChange={(e) =>
              setEdits((prev) => ({ ...prev, [id]: e.target.value }))
            }
            placeholder="https://…/api/telegram/webhook"
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          {shown && isLocalOrPrivateUrl(shown) && (
            <span className="block rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[12px] leading-relaxed text-warn">
              {x(
                "সতর্কতা: এটি localhost/private URL। Telegram সার্ভার এখানে পৌঁছাতে পারবে না, তাই Approve/Decline বাটন কাজ করবে না। Public https tunnel বা deployed domain দিয়ে তারপর Set webhook চাপুন।",
                "Warning: this is a localhost/private URL. Telegram servers cannot reach it, so Approve/Decline buttons will not work. Use a public HTTPS tunnel or deployed domain, then press Set webhook.",
              )}
            </span>
          )}
          {(() => {
            const msg = validateTelegramSetting("telegram_webhook_url", shown);
            return msg ? (
              <span className="block rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[12px] leading-relaxed text-bad">
                {x(msg.bn, msg.en)}
              </span>
            ) : null;
          })()}
        </label>
      );
    }
    if (typeof row.value === "boolean" || row.key === "phone_verification_required" || row.key === "telegram_channel_enabled") {
      return (
        <div key={row.key} className="flex items-center justify-between gap-3 py-1">
          <span className="text-[14px] font-medium">{fieldLabel(row.key, x)}</span>
          <Switch
            on={v === true || v === "true"}
            onChange={(val) => setEdits((prev) => ({ ...prev, [id]: val }))}
          />
        </div>
      );
    }
    if (COLOR_KEYS.has(row.key)) {
      return (
        <label key={row.key} id={`field-${row.segment}:${row.key}`} className="grid gap-1">
          <span className="text-[13px] font-medium">{fieldLabel(row.key, x)}</span>
          <span className="flex gap-2 items-center">
            <input
              type="color"
              value={typeof v === "string" && v.startsWith("#") ? v : "#1F5A44"}
              onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
              className="w-11 h-11 rounded-lg border border-line bg-surface cursor-pointer"
            />
            <input
              value={String(v)}
              maxLength={maxLengthOf(row.key)}
              onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
              className="flex-1 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
          </span>
        </label>
      );
    }
    if (TEXTAREA_KEYS.has(row.key)) {
      return (
        <label key={row.key} id={`field-${row.segment}:${row.key}`} className="grid gap-1">
          {labelWithCounter(row, String(v))}
          <textarea
            value={String(v)}
            maxLength={maxLengthOf(row.key)}
            onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
            rows={3}
            className="w-full px-3 py-2 rounded-lg bg-surface border border-line outline-none text-[14px] focus:border-accent"
          />
          {HELP[row.key] && (
            <span className="text-[12px] text-muted">
              {x(HELP[row.key][0], HELP[row.key][1])}
            </span>
          )}
        </label>
      );
    }
    if (row.key === "logo_url" || row.key === "favicon_url") {
      return (
        <div key={row.key} className="grid gap-1">
          {labelWithCounter(row, String(v))}
          <span className="flex gap-2 items-center flex-wrap">
            <input
              value={String(v)}
              maxLength={maxLengthOf(row.key)}
              onChange={(e) => setEdits((prev) => ({ ...prev, [id]: e.target.value }))}
              placeholder="https://…"
              className="flex-1 min-w-40 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
            />
            <label className="h-11 px-3 rounded-lg bg-surface2 border border-line grid place-items-center text-[14px] cursor-pointer">
              {uploadingKey === row.key
                ? x("আপলোড হচ্ছে…", "Uploading…")
                : x("ছবি আপলোড", "Upload image")}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadAsset(row, f);
                  e.target.value = "";
                }}
              />
            </label>
          </span>
          {typeof v === "string" && v && (
            <span className="text-[12px] text-muted break-all">{v}</span>
          )}
        </div>
      );
    }
    // Secret fields (SMTP password, storage secret key, Telegram
    // token…): password-type input so a set value renders as dots,
    // never blank, with an eye button to reveal the real value.
    // An unset secret shows an empty input with a "not set yet"
    // placeholder. Only changed values are sent on save.
    const secret = row.isSecret;
    const shown = showSecrets[row.key] ?? false;
    const secretValue = displayOf(row);
    return (
      <label key={row.key} id={`field-${row.segment}:${row.key}`} className="grid gap-1">
        {typeof row.value === "number" ? (
          <span className="text-[13px] font-medium">{fieldLabel(row.key, x)}</span>
        ) : (
          labelWithCounter(row, secretValue)
        )}
        <span className="flex gap-2 items-center">
          <input
            value={secretValue}
            type={
              secret
                ? shown
                  ? "text"
                  : "password"
                : typeof row.value === "number"
                  ? "number"
                  : "text"
            }
            maxLength={typeof row.value === "number" ? undefined : maxLengthOf(row.key)}
            min={NUMBER_RANGES[row.key]?.[0]}
            max={NUMBER_RANGES[row.key]?.[1]}
            autoComplete="off"
            placeholder={
              secret && !secretValue
                ? PLACEHOLDERS[row.key] ??
                  x("এখনো সেট করা হয়নি", "Not set yet")
                : PLACEHOLDERS[row.key]
            }
            onChange={(e) => {
              const raw = e.target.value;
              const parsed =
                typeof row.value === "number"
                  ? raw === ""
                    ? 0
                    : Number(raw)
                  : raw;
              setEdits((prev) => ({ ...prev, [id]: parsed }));
            }}
            className="flex-1 min-w-0 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          {secret && (
            <button
              type="button"
              aria-label={
                shown ? x("লুকান", "Hide value") : x("দেখুন", "Show value")
              }
              onClick={() =>
                setShowSecrets((prev) => ({ ...prev, [row.key]: !shown }))
              }
              className="w-11 h-11 shrink-0 grid place-items-center rounded-lg border border-line bg-surface hover:bg-surface2 cursor-pointer"
            >
              <Icon n={shown ? "EyeOff" : "Eye"} s={18} />
            </button>
          )}
        </span>
        {HELP[row.key] && (
          <span className="text-[12px] text-muted">
            {x(HELP[row.key][0], HELP[row.key][1])}
          </span>
        )}
        {(() => {
          const msg = validateTelegramSetting(row.key, secretValue);
          return msg ? (
            <span className="block rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[12px] leading-relaxed text-bad">
              {x(msg.bn, msg.en)}
            </span>
          ) : null;
        })()}
        {(row.key === "sold_revert_window_days" ||
          row.key === "cleanup_sold_image_days") &&
          soldTimeConflict() && (
            <span className="block rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[12px] leading-relaxed text-warn">
              {x(
                "সতর্কতা: বিক্রি ফিরিয়ে Active করার সময়সীমা ছবি মোছার দিনের চেয়ে কম রাখুন। সমান বা বেশি হলে, বা ০ দিয়ে সময়সীমা বন্ধ রাখলে, ফেরানো লিস্টিংয়ে ছবি নাও থাকতে পারে, কারণ ছবি আগেই মুছে যেতে পারে।",
                "Warning: keep the sold revert window below the sold image cleanup days. If it is equal or longer, or 0 for no limit, a reverted listing may have no photos because they were already deleted.",
              )}
            </span>
          )}
      </label>
    );
}
