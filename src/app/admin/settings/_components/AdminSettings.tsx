// HatBadal — one of the three site settings pages (Site Info /
// Texts / Technical, see src/lib/settings-pages.ts). Super Admin,
// or a dynamic role granting site_settings.basic / .technical
// (the API enforces it; a direct visit to a page the caller
// cannot open redirects to the page they can). Entering the
// page needs no 2FA code; SAVING is a sensitive action and asks
// through the TOTP modal when the 15-minute window has expired,
// then retries the same save. Section cards pack in two masonry
// columns on desktop (natural height, no stretched empty space),
// stacked on mobile, with a sticky section index on top that
// smooth-scrolls to each card. Saving is one floating button for the whole page. Secrets show
// masked and stay unchanged when left empty. Logo / favicon
// upload replaces the old file. Purge Cache clears the 7-day
// settings cache. Character limits come from the central map in
// src/lib/field-limits.ts and show as a live counter.

"use client";

import { num } from "@/lib/i18n";
import { Banner, Btn, Icon, SkeletonInline, SkeletonSettings } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal from "@/components/auth/TotpConfirmModal";
import CleanupCard from "./CleanupCard";
import StorageProvidersEditor from "./StorageProvidersEditor";
import RemoteConfigInfoCard from "./RemoteConfigInfoCard";
import {
  SECTIONS,
  SECTION_ORDER,
  settingsAnchorHref,
} from "./settings-sections";
import {
  settingsLandingPage,
  settingsPage,
  type SettingsPageId,
} from "@/lib/settings-pages";
import SettingsTabs from "./SettingsTabs";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useAdminSettings } from "./useAdminSettings";
import SettingsField from "./SettingsField";
import SettingsNav from "./SettingsNav";

export default function AdminSettings({ page }: { page: SettingsPageId }) {
  const router = useRouter();
  const meta = settingsPage(page);
  const {
    x, lang, status, basic, technical, access, totpRetry, setTotpRetry,
    loading, forbidden, setEdits, saving, purging, purge,
    testingTelegram, testTelegram, testingPayment, testPayment,
    paymentTest, smsTestPhone, setSmsTestPhone, testingSms, testSms,
    smsTest, smtpTestEmail, setSmtpTestEmail, smtpTestTemplate, setSmtpTestTemplate, testingSmtp, testSmtp,
    smtpTest, telegramTest, webhookStatus, settingWebhook, setWebhook,
    webhookSet, uploadingKey, uploadAsset, showSecrets, setShowSecrets,
    activeSection, scrollToSection, valueOf, displayOf, labelWithCounter,
    maxLengthOf, savePage, soldTimeConflict, webhookUrlValue,
    isDirty, dirtySectionIds,
  } = useAdminSettings(page);
  const [storageDirty, setStorageDirty] = useState(false);
  const [emailEventsOpen, setEmailEventsOpen] = useState(false);
  const [storageSaving, setStorageSaving] = useState(false);
  const storageSaveRef = useRef<(() => void) | null>(null);
  const anyDirty = isDirty || storageDirty;
  const anySaving = saving || storageSaving;
  const saveAll = () => {
    if (isDirty) savePage();
    if (storageDirty) storageSaveRef.current?.();
  };

  // Direct-URL guard: basic opens Site Info + Texts, technical
  // opens Technical. A caller on the wrong page is sent to the
  // page their permission opens, keeping a #settings-<id> anchor
  // when it belongs there (old Proposals/Donations anchors map to
  // the Technical cards holding their TECHNICAL fields).
  const canOpen =
    meta.permission === "site_settings.basic" ? access.basic : access.technical;
  const landing = settingsLandingPage(access);
  useEffect(() => {
    if (loading || forbidden || canOpen || !landing) return;
    const hash = window.location.hash.replace("#", "");
    const sectionId = hash.startsWith("settings-")
      ? hash.slice("settings-".length)
      : null;
    const target = sectionId
      ? settingsAnchorHref(sectionId, access)
      : landing.href;
    router.replace(
      target.startsWith(meta.href) ? landing.href : target,
    );
  }, [loading, forbidden, canOpen, landing, access, meta.href, router]);

  if (
    status === "loading" ||
    (loading && !forbidden) ||
    (!forbidden && !canOpen && landing)
  ) {
    // Header and tabs stay put; only the content area below
    // them shows the skeleton, so a tab switch never looks
    // like a full page reload.
    return (
      <div>
        <AdminTitle
          title={x(
            `সাইট সেটিংস · ${meta.titleBn}`,
            `Site Settings · ${meta.titleEn}`,
          )}
          sub={x(meta.subBn, meta.subEn)}
        />
        <SettingsTabs x={x} page={page} access={access} isDirty={isDirty} />
        <SkeletonSettings
          label={x("সাইট সেটিংস লোড হচ্ছে", "Loading site settings")}
        />
      </div>
    );
  }
  if (forbidden) {
    return (
      <Card className="text-center py-12 grid gap-2 justify-items-center">
        <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
          <Icon n="Lock" s={24} />
        </span>
        <div className="font-serif font-bold text-[17px]">
          {x("প্রবেশাধিকার নেই", "No access")}
        </div>
        <p className="text-[14px] text-muted">
          {x(
            "সাইট সেটিংস শুধু Super Admin, অথবা অনুমতি পাওয়া রোল বদলাতে পারে।",
            "Site Settings is for the Super Admin, or a role granted access.",
          )}
        </p>
      </Card>
    );
  }

  const allRows = [...basic, ...technical];
  const rowsByKey = new Map(allRows.map((row) => [row.key, row]));
  // Only sections the caller has access to (their rows came back
  // from the API). A basic-only grant hides every technical card.
  const visibleSections = SECTIONS.filter(
    (section) =>
      section.page === page &&
      // Payment methods already sit in the Site Info Donations
      // card; the Technical copy renders only without basic access.
      (section.id !== "donation-methods" || !access.basic) &&
      section.keys.some((key) => rowsByKey.has(key)),
  ).sort(
    (a, b) => SECTION_ORDER.indexOf(a.id) - SECTION_ORDER.indexOf(b.id),
  );
  const visibleById = new Map(visibleSections.map((s) => [s.id, s]));

  return (
    <div>
      <AdminTitle
        title={x(
          `সাইট সেটিংস · ${meta.titleBn}`,
          `Site Settings · ${meta.titleEn}`,
        )}
        sub={x(meta.subBn, meta.subEn)}
        actions={
          <Btn
            v="secondary"
            size="sm"
            icon="RotateCcw"
            st={purging ? "disabled" : "default"}
            onClick={purge}
          >
            {purging ? x("পরিষ্কার হচ্ছে…", "Purging…") : x("ক্যাশ পরিষ্কার করুন", "Purge cache")}
          </Btn>
        }
      />

      <SettingsTabs x={x} page={page} access={access} isDirty={isDirty} />

      <SettingsNav
        x={x}
        page={page}
        visibleById={visibleById}
        access={access}
        activeSection={activeSection}
        scrollToSection={scrollToSection}
      />

      {page === "technical" && (
        <Banner t="info" icon="Info">
        {x(
          "গোপন তথ্য (টোকেন, কী, পাসওয়ার্ড) এনক্রিপ্ট করে সংরক্ষণ করা হয়। খালি রাখলে আগের মানটাই থাকবে।",
          "Secrets (tokens, keys, passwords) are stored encrypted. Leave empty to keep the stored value.",
        )}
        </Banner>
      )}

      {visibleSections.length === 0 && (
        <Card className="mt-4 py-10 text-center text-[14px] text-muted">
          {x(
            "এই পাতায় দেখানোর মতো কোনো সেটিংস নেই।",
            "No settings to show on this page.",
          )}
        </Card>
      )}

      {/* Masonry columns: each card keeps its natural height and
          packs tightly, so a short card never stretches to match a
          long neighbour. Stacked single column on mobile. */}
      <div className="columns-1 md:columns-2 gap-5 mt-4">
        {visibleSections.map((section) => (
          <div
            key={section.id}
            id={`settings-${section.id}`}
            className="scroll-mt-52 lg:scroll-mt-44 break-inside-avoid mb-5"
          >
            <Card className="grid gap-3 content-start">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <span className="grid gap-0.5">
                  <b>{x(section.titleBn, section.titleEn)}</b>
                  <span className="text-[12.5px] text-muted">
                    {x(section.descBn, section.descEn)}
                  </span>
                </span>
                {dirtySectionIds.has(section.id) && (
                  <span
                    aria-label={x("সংরক্ষণ হয়নি", "Unsaved changes")}
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent"
                  />
                )}
              </div>
              {section.id === "payment-verification" && (
                <div className="grid gap-2">
                  <p className="rounded-lg bg-surface2 border border-line px-3 py-2 text-[12.5px] text-muted leading-relaxed">
                    {x(
                      "MMS payment verification-এর জন্য এই সেটিংস। Base URL, endpoint path ও ঐচ্ছিক Bearer key Super Admin নিজে বসাবেন। যাচাই সবসময় সার্ভার থেকে হবে, ব্রাউজার থেকে নয়।",
                      "Settings for MMS payment verification. The Super Admin sets the base URL, endpoint path and optional bearer key. Verification always runs server-side, never from the browser.",
                    )}
                  </p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="BadgeCheck"
                      st={testingPayment ? "disabled" : "default"}
                      onClick={testPayment}
                    >
                      {testingPayment
                        ? x("টেস্ট হচ্ছে…", "Testing…")
                        : x("সংযোগ টেস্ট করুন", "Test connection")}
                    </Btn>
                    {paymentTest && (
                      <span className="text-[13px] text-muted break-words">{paymentTest}</span>
                    )}
                  </div>
                  <p className="text-[12px] text-muted">
                    {x(
                      "আগে সেটিংস সেভ করুন, তারপর টেস্ট করুন। টেস্টে একটি dummy TrxID পাঠানো হবে।",
                      "Save the settings first, then test. The test sends a dummy TrxID.",
                    )}
                  </p>
                </div>
              )}
              {section.id === "sms-gateway" && (
                <div className="grid gap-2">
                  <p className="rounded-lg bg-surface2 border border-line px-3 py-2 text-[12.5px] text-muted leading-relaxed">
                    {x(
                      "Relay compatible: এই SMS সেটিংস relay.sabbirmms.com গেটওয়ের জন্য তৈরি, অন্য কোনো গেটওয়ের সাথে গুলিয়ে ফেলবেন না। Base URL, path ও Bearer key Super Admin নিজে বসাবেন। SMS সবসময় সার্ভার থেকে যাবে।",
                      "Relay compatible: these SMS settings are built for the relay.sabbirmms.com gateway, not another gateway. The Super Admin sets the base URL, paths and bearer key. SMS is always sent server-side.",
                    )}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <input
                      value={smsTestPhone}
                      onChange={(e) => setSmsTestPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      inputMode="tel"
                      autoComplete="off"
                      className="flex-1 min-w-40 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
                    />
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Send"
                      st={testingSms ? "disabled" : "default"}
                      onClick={testSms}
                    >
                      {testingSms
                        ? x("পাঠানো হচ্ছে…", "Sending…")
                        : x("টেস্ট SMS পাঠান", "Send test SMS")}
                    </Btn>
                  </div>
                  {smsTest && (
                    <span className="text-[13px] text-muted break-words">{smsTest}</span>
                  )}
                  <p className="text-[12px] text-muted">
                    {x(
                      "আগে সেটিংস সেভ করুন, তারপর নিজের নম্বরে টেস্ট SMS পাঠান।",
                      "Save the settings first, then send a test SMS to your own number.",
                    )}
                  </p>
                </div>
              )}
              {section.id === "smtp" && (
                <div className="grid gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <input
                      value={smtpTestEmail}
                      onChange={(e) => setSmtpTestEmail(e.target.value)}
                      placeholder={x(
                        "নিজের ইমেইল (খালি রাখলে নিজের ঠিকানায় যাবে)",
                        "Your email (empty sends to your own address)",
                      )}
                      type="email"
                      inputMode="email"
                      autoComplete="off"
                      aria-label={x("টেস্ট ইমেইলের ঠিকানা", "Test email address")}
                      className="flex-1 min-w-40 h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
                    />
                    <select
                      value={smtpTestTemplate}
                      onChange={(e) => setSmtpTestTemplate(e.target.value)}
                      aria-label={x("টেস্ট টেমপ্লেট", "Test template")}
                      className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
                    >
                      <option value="">{x("সাধারণ টেস্ট (plain)", "Plain test (default)")}</option>
                      <option value="NEW_PROPOSAL">{x("নতুন প্রস্তাব", "New proposal")}</option>
                      <option value="ACCEPTED">{x("প্রস্তাব গ্রহণ", "Proposal accepted")}</option>
                      <option value="TUTOR_CONTACT_REQUEST">{x("টিউটর যোগাযোগ", "Tutor contact request")}</option>
                      <option value="TUTOR_APPLICATION">{x("টিউটর আবেদন", "Tutor application")}</option>
                      <option value="TUTOR_MATCH">{x("টিউটর মিল", "Tutor match")}</option>
                      <option value="LISTING_APPROVED">{x("লিস্টিং অনুমোদন", "Listing approved")}</option>
                      <option value="LISTING_REJECTED">{x("লিস্টিং প্রত্যাখ্যান", "Listing rejected")}</option>
                    </select>
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Send"
                      st={testingSmtp ? "disabled" : "default"}
                      onClick={testSmtp}
                    >
                      {testingSmtp
                        ? x("পাঠানো হচ্ছে…", "Sending…")
                        : x("টেস্ট ইমেইল পাঠান", "Send test email")}
                    </Btn>
                  </div>
                  {smtpTest && (
                    <span className="text-[13px] text-muted break-words">{smtpTest}</span>
                  )}
                  <p className="text-[12px] text-muted">
                    {x(
                      "আগে SMTP সেটিংস সেভ করুন, তারপর টেস্ট করুন। সেভ করা সেটিংস দিয়েই সার্ভার থেকে আসল ইমেইল যাবে।",
                      "Save the SMTP settings first, then test. A real email is sent server-side with the saved settings.",
                    )}
                  </p>
                  <p className="rounded-lg bg-surface2 border border-line px-3 py-2 text-[12.5px] text-muted leading-relaxed">
                    {x(
                      "SSL আলাদা করে চালু করতে হয় না, পোর্ট অনুযায়ী নিজে নিজে হয়: পোর্ট ৪৬৫ দিলে SSL/TLS চালু, পোর্ট ৫৮৭ দিলে STARTTLS দিয়ে সুরক্ষিত সংযোগ। তাই এখানে SSL toggle নেই।",
                      "SSL needs no separate switch, it follows the port automatically: port 465 means SSL/TLS on, port 587 upgrades with STARTTLS. That is why there is no SSL toggle here.",
                    )}
                  </p>
                </div>
              )}
              {section.id === "cleanup" && (
                <CleanupCard
                  onNeedTwoFactor={(retry) => setTotpRetry(() => retry)}
                />
              )}
              {section.id === "storage" && (
                <StorageProvidersEditor
                  onNeedTwoFactor={(retry) => setTotpRetry(() => retry)}
                  onSaveState={(dirty, savingNow, save) => {
                    setStorageDirty(dirty);
                    setStorageSaving(savingNow);
                    storageSaveRef.current = save;
                  }}
                />
              )}
              {section.id === "telegram" && (
                <div className="grid gap-1.5">
                  <div className="flex items-center gap-3 flex-wrap">
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Send"
                      st={testingTelegram ? "disabled" : "default"}
                      onClick={testTelegram}
                    >
                      {testingTelegram
                        ? x("পাঠানো হচ্ছে…", "Sending…")
                        : x("টেস্ট মেসেজ পাঠান", "Send test message")}
                    </Btn>
                    {telegramTest && (
                      <span className="text-[13px] text-muted break-words">{telegramTest}</span>
                    )}
                  </div>
                  <p className="text-[12px] text-muted">
                    {x(
                      "অনুমোদন / প্রত্যাখ্যান বাটনসহ একটি টেস্ট মেসেজ যাবে। বাটন চাপলে কোনো লিস্টিং বদলাবে না।",
                      "Sends a test message with Approve / Decline buttons. Tapping them changes no listing.",
                    )}
                  </p>
                  <div className="flex items-center gap-3 flex-wrap">
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Link2"
                      st={settingWebhook ? "disabled" : "default"}
                      onClick={setWebhook}
                    >
                      {settingWebhook
                        ? x("সেট হচ্ছে…", "Setting…")
                        : x("ওয়েবহুক সেট করুন", "Set webhook")}
                    </Btn>
                    {webhookSet && (
                      <span className="text-[13px] text-muted break-words">{webhookSet}</span>
                    )}
                  </div>
                  <p className="text-[12px] text-muted break-words">
                    {webhookStatus === null
                      ? <SkeletonInline className="h-4 w-56" />
                      : webhookStatus.config_error
                        ? webhookStatus.config_error
                        : !webhookStatus.ok
                          ? x(
                              `Telegram অবস্থা পড়া যায়নি: ${webhookStatus.description ?? "unknown error"}`,
                              `Could not read Telegram status: ${webhookStatus.description ?? "unknown error"}`,
                            )
                          : webhookStatus.url
                            ? x(
                                `ওয়েবহুক চালু আছে: ${webhookStatus.url}`,
                                `Webhook is set: ${webhookStatus.url}`,
                              )
                            : x(
                                "ওয়েবহুক এখনো সেট করা হয়নি। Public https URL দিয়ে Set webhook চাপুন।",
                                "Webhook is not set yet. Enter a public HTTPS URL and press Set webhook.",
                              )}
                  </p>
                  {webhookStatus?.link_base && (
                    <p className="text-[12px] text-muted break-words">
                      {x(
                        `View Product লিংকের ঠিকানা: ${webhookStatus.link_base}`,
                        `View Product link base: ${webhookStatus.link_base}`,
                      )}
                    </p>
                  )}
                  {webhookStatus?.link_base_is_local && (
                    <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[12px] leading-relaxed text-warn">
                      {x(
                        "সতর্কতা: লিংকের ঠিকানা localhost বা প্রাইভেট। View Product বাটন ফোন থেকে নাও খুলতে পারে, আর Telegram বাটনটি বাতিল করলে মেসেজ বাটন ছাড়াই আবার পাঠানো হবে। উপরে পাবলিক সাইট URL-এ ডিপ্লয় করা ডোমেইন বা টানেল URL বসান।",
                        "Warning: the link base is localhost or private. View Product buttons may not open from a phone, and if Telegram rejects the button the message is resent without it. Set a deployed domain or tunnel URL as the Public site URL above.",
                      )}
                    </p>
                  )}
                  {webhookStatus?.url && webhookStatus.url_is_public === false && (
                    <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[12px] leading-relaxed text-warn">
                      {x(
                        "সতর্কতা: Telegram-এ সেট করা webhook URL public নয়। Telegram localhost/private address-এ callback পাঠাতে পারে না। Tunnel বা deployed domain ব্যবহার করে আবার Set webhook চাপুন।",
                        "Warning: the webhook URL registered with Telegram is not public. Telegram cannot send callbacks to localhost/private addresses. Use a tunnel or deployed domain and press Set webhook again.",
                      )}
                    </p>
                  )}
                  {webhookStatus !== null &&
                    webhookStatus.pending_update_count !== null &&
                    webhookStatus.pending_update_count > 0 && (
                      <p className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[12px] leading-relaxed text-warn">
                        {x(
                          `অপেক্ষমাণ আপডেট: ${num(webhookStatus.pending_update_count, lang)}টি। এর মানে Telegram callback পৌঁছাতে ব্যর্থ হচ্ছে। Public webhook URL ঠিক করে আবার Set webhook চাপুন।`,
                          `Pending updates: ${webhookStatus.pending_update_count}. Telegram callback delivery is failing. Fix the public webhook URL and press Set webhook again.`,
                        )}
                      </p>
                    )}
                  {webhookStatus?.last_error_message && (
                    <p className="rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[12px] leading-relaxed text-bad break-words">
                      {x(
                        `Telegram শেষ ত্রুটি: ${webhookStatus.last_error_message}`,
                        `Telegram last error: ${webhookStatus.last_error_message}`,
                      )}
                    </p>
                  )}
                  {webhookStatus?.last_failure && (
                    <p className="rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[12px] leading-relaxed text-bad break-words">
                      {x(
                        `সাইটে রেকর্ড করা শেষ Telegram ব্যর্থতা: ${webhookStatus.last_failure.message}`,
                        `Last Telegram failure recorded by the site: ${webhookStatus.last_failure.message}`,
                      )}
                    </p>
                  )}
                  {webhookStatus?.last_success && (
                    <p className="text-[12px] text-muted break-words">
                      {x(
                        `শেষ সফল Telegram কাজ: ${webhookStatus.last_success.message}`,
                        `Last successful Telegram action: ${webhookStatus.last_success.message}`,
                      )}
                    </p>
                  )}
                  <p className="text-[12px] text-muted">
                    {x(
                      "টোকেন, চ্যাট আইডি বা webhook secret বদলালে আগে Save করুন। Secret বদলানোর পর অবশ্যই আবার Set webhook চাপুন, না হলে callback secret mismatch হবে। Test আর Set webhook সবসময় saved settings ব্যবহার করে।",
                      "After changing the token, chat ID or webhook secret, Save first. After changing the secret you must press Set webhook again or callbacks will fail with a secret mismatch. Test and Set webhook always use saved settings.",
                    )}
                  </p>
                </div>
              )}
              {(() => {
                const renderField = (key: string) => {
                  const row = rowsByKey.get(key);
                  return row ? (
                    <SettingsField
                      key={row.key}
                      row={row}
                      x={x}
                      valueOf={valueOf}
                      displayOf={displayOf}
                      labelWithCounter={labelWithCounter}
                      maxLengthOf={maxLengthOf}
                      setEdits={setEdits}
                      showSecrets={showSecrets}
                      setShowSecrets={setShowSecrets}
                      uploadingKey={uploadingKey}
                      uploadAsset={uploadAsset}
                      soldTimeConflict={soldTimeConflict}
                      webhookUrlValue={webhookUrlValue}
                    />
                  ) : null;
                };
                if (section.id !== "smtp") {
                  return section.keys.map(renderField);
                }
                // SMTP card: the master toggle always shows; the
                // per-event toggles live in their own expandable
                // sub-card so the card stays short. Limits and the
                // server fields follow below.
                const eventKeys = section.keys.filter((k) =>
                  k.startsWith("email_event_"),
                );
                const eventsOn = eventKeys.filter((k) => {
                  const row = rowsByKey.get(k);
                  return row ? valueOf(row) === true : false;
                }).length;
                const restKeys = section.keys.filter(
                  (k) =>
                    k !== "email_notifications_enabled" &&
                    !k.startsWith("email_event_"),
                );
                return (
                  <>
                    {renderField("email_notifications_enabled")}
                    <div className="rounded-lg border border-line bg-surface2 p-3 grid gap-2.5">
                      <button
                        type="button"
                        aria-expanded={emailEventsOpen}
                        onClick={() => setEmailEventsOpen((v) => !v)}
                        className="flex items-center gap-2 min-h-11 text-left cursor-pointer"
                      >
                        <Icon
                          n="ChevronDown"
                          s={16}
                          c={`text-muted transition-transform ${emailEventsOpen ? "" : "-rotate-90"}`}
                        />
                        <span className="grid gap-0.5">
                          <b className="text-[14px]">
                            {x("ঘটনা অনুযায়ী ইমেইল", "Email by event")}
                          </b>
                          <span className="text-[12px] text-muted">
                            {x(
                              `${num(eventsOn, lang)}টি চালু · খুলতে চাপ দিন`,
                              `${eventsOn} on · tap to ${emailEventsOpen ? "close" : "open"}`,
                            )}
                          </span>
                        </span>
                      </button>
                      {emailEventsOpen && eventKeys.map(renderField)}
                    </div>
                    {restKeys.map(renderField)}
                  </>
                );
              })()}
            </Card>
          </div>
        ))}
      </div>

      {page === "technical" && access.technical && <RemoteConfigInfoCard />}

      {/* Floating save: only while this page has unsaved changes.
          Saves every changed section on the page at once. Sits
          above the mobile bottom nav and the safe area. */}
      {anyDirty &&
        createPortal(
        <div className="fixed right-4 z-50 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6 lg:right-6 rounded-[6px] shadow-lg">
          <Btn
            size="lg"
            icon="Save"
            st={anySaving ? "disabled" : "default"}
            onClick={saveAll}
          >
            {anySaving
              ? x("সেভ হচ্ছে…", "Saving…")
              : x("সেভ করুন", "Save all")}
          </Btn>
        </div>,
        document.body,
        )}

      {totpRetry && (
        <TotpConfirmModal
          title={x(
            "সেভ করার আগে যাচাই করুন",
            "Verify before saving",
          )}
          onClose={() => setTotpRetry(null)}
          onVerified={() => {
            const retry = totpRetry;
            setTotpRetry(null);
            retry();
          }}
        />
      )}
    </div>
  );
}
