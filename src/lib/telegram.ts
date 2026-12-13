// HatBodol — Telegram bot (Phase 6).
// The bot does NOT exist yet: the user creates it with @BotFather and
// pastes the token + chat/channel IDs into Site Settings > Technical
// (see docs/telegram.md). Everything here reads those settings.
// With no token configured the helpers never break the listing flow:
// calls return a typed failure instead of throwing. Failures are also
// written to the audit log so the admin settings page can show the
// last Telegram error instead of failing silently.

import db from "@/lib/db";
import { effectiveFullName } from "@/lib/display-name";
import { moduleMetaByEnum } from "@/lib/modules";
import { getSecretSetting, getSetting, toBool } from "@/lib/site-settings";

export interface TelegramConfig {
  token: string;
  chatId: string;
  channelId: string;
  webhookSecret: string;
  configError: string;
}

async function readSecret(key: string): Promise<{ value: string; error: string }> {
  try {
    return {
      value: (await getSecretSetting("TECHNICAL", key)).trim(),
      error: "",
    };
  } catch {
    return {
      value: "",
      error:
        "Telegram secret could not be decrypted. Check ENCRYPTION_KEY, then save the Telegram token and webhook secret again.",
    };
  }
}

export async function getTelegramConfig(): Promise<TelegramConfig> {
  const [token, webhookSecret, chatId, channelId] = await Promise.all([
    readSecret("telegram_bot_token"),
    readSecret("telegram_webhook_secret"),
    getSetting<unknown>("TECHNICAL", "telegram_chat_id", ""),
    getSetting<unknown>("TECHNICAL", "telegram_channel_id", ""),
  ]);
  return {
    token: token.value,
    chatId: String(chatId ?? "").trim(),
    channelId: String(channelId ?? "").trim(),
    webhookSecret: webhookSecret.value,
    configError: token.error || webhookSecret.error,
  };
}

/** Review messages go to the admin chat/group first. The public
 *  channel is only the fallback when no review chat is configured;
 *  channel posting for approved listings uses channelId separately. */
export function telegramTargetChat(cfg: TelegramConfig): string {
  return cfg.chatId || cfg.channelId;
}

export async function recordTelegramEvent(
  ok: boolean,
  operation: string,
  message: string,
  extraDetails: Record<string, unknown> = {},
): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        actorId: null,
        action: ok ? "telegram.success" : "telegram.failure",
        entityType: "Telegram",
        entityId: operation,
        details: {
          operation,
          message: message.slice(0, 500),
          ...extraDetails,
        },
      },
    });
  } catch {
    // Diagnostics must never break the listing or webhook flow.
  }
}

export interface TelegramDiagnostic {
  message: string;
  at: string;
}

export async function getTelegramDiagnostics(): Promise<{
  lastFailure: TelegramDiagnostic | null;
  lastSuccess: TelegramDiagnostic | null;
}> {
  try {
    const rows = (await db.auditLog.findMany({
      where: { action: { in: ["telegram.failure", "telegram.success"] } },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { action: true, details: true, createdAt: true },
    })) as { action: string; details: unknown; createdAt: Date }[];
    const pick = (action: string): TelegramDiagnostic | null => {
      const row = rows.find((r) => r.action === action);
      if (!row) return null;
      const details = row.details as { operation?: unknown; message?: unknown } | null;
      const operation = typeof details?.operation === "string" ? details.operation : "telegram";
      const message = typeof details?.message === "string" ? details.message : "";
      return {
        message: message ? `${operation}: ${message}` : operation,
        at: row.createdAt.toISOString(),
      };
    };
    return {
      lastFailure: pick("telegram.failure"),
      lastSuccess: pick("telegram.success"),
    };
  } catch {
    return { lastFailure: null, lastSuccess: null };
  }
}

/** Telegram can only call public HTTPS URLs. Localhost, private LAN
 *  addresses and .local names are rejected before setWebhook, and
 *  View Product buttons are always attempted (even on localhost,
 *  at the admin's request); if Telegram rejects the button URL the
 *  send retries once without that button, so the review message
 *  itself is never lost over a link. */
export function isPublicHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return false;
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host === "::1"
    ) {
      return false;
    }
    const parts = host.split(".").map(Number);
    if (parts.length === 4 && parts.every((n) => Number.isInteger(n))) {
      const [a, b] = parts;
      if (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        a >= 224
      ) {
        return false;
      }
    }
    return host.includes(".");
  } catch {
    return false;
  }
}

export function isTelegramConfigured(cfg: TelegramConfig): boolean {
  return Boolean(cfg.token && telegramTargetChat(cfg));
}

/** Latin digits to Bangla digits, for prices in messages. */
export function bnDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
}

interface TelegramApiResult {
  ok: boolean;
  result?: {
    message_id?: number;
    url?: string;
    pending_update_count?: number;
    last_error_message?: string;
  };
  description?: string;
  error_code?: number;
}

/** Normalise a site URL typed by the admin: trim, add https://
 *  when no scheme was given, strip trailing slashes. Returns ""
 *  when it does not parse as an http(s) URL. */
export function normalizeSiteUrl(value: string): string {
  let v = value.trim();
  if (!v) return "";
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  try {
    const url = new URL(v);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
  } catch {
    return "";
  }
}

/** True when the link base only opens on the same machine
 *  (localhost / private LAN), so Telegram buttons may not open
 *  from a phone. */
export function isLocalSiteUrl(value: string): boolean {
  return Boolean(value) && !isPublicHttpsUrl(value);
}

/** Public site URL for "View Product" and other outside links.
 *  Source order: Site Settings site_public_url (TECHNICAL), then
 *  the older site_url key, then NEXTAUTH_URL. Returns "" when
 *  none is set or none parses, so callers omit the button instead
 *  of building a broken link. A localhost base is returned as-is:
 *  the button is attempted and the send retries without it if
 *  Telegram rejects the URL. */
export async function getSiteUrl(): Promise<string> {
  for (const key of ["site_public_url", "site_url"]) {
    try {
      const fromSetting = await getSetting<string>("TECHNICAL", key, "");
      const normalized = normalizeSiteUrl(fromSetting ?? "");
      if (normalized) return normalized;
    } catch {
      // Fall through to the next source.
    }
  }
  return normalizeSiteUrl(process.env.NEXTAUTH_URL ?? "");
}

/** Default webhook URL: site URL + the webhook path, or "" when
 *  no site URL is known. */
export async function getDefaultWebhookUrl(): Promise<string> {
  const siteUrl = await getSiteUrl();
  return siteUrl ? `${siteUrl}/api/telegram/webhook` : "";
}

export interface TelegramAreaNode {
  level: string;
  nameBn: string;
  nameEn: string;
}

export interface TelegramListingDetails {
  id: string;
  status: string;
  sellerId: string;
  title: string;
  price: number;
  originalPrice: number | null;
  description: string;
  module: string;
  categoryBn: string;
  categoryEn: string;
  condition: string;
  /** Leaf-to-root: Area, Upazila/Thana, District, Division. */
  areaChain: TelegramAreaNode[];
  sellerName: string;
  createdAt: Date;
  photoCount: number;
  coverUrl: string;
  youtubeVideoId: string | null;
}

function truncateTelegramText(value: string, maxLength: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) return clean;
  if (maxLength <= 1) return "…".slice(0, maxLength);
  return `${clean.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

/** Detailed location from the stored hierarchy. The input chain is
 *  leaf-to-root, as loaded by walking parentId; the message reads
 *  Area, Upazila/Thana, District, Division. */
export function formatTelegramArea(chain: TelegramAreaNode[]): string {
  const parts: string[] = [];
  for (const node of chain) {
    let nameBn = node.nameBn.trim();
    let nameEn = node.nameEn.trim();
    if (node.level === "DIVISION") {
      if (nameBn && !nameBn.includes("বিভাগ")) nameBn = `${nameBn} বিভাগ`;
      if (nameEn && !/division/i.test(nameEn)) nameEn = `${nameEn} Division`;
    }
    const part =
      nameBn && nameEn && nameBn !== nameEn
        ? `${nameBn} (${nameEn})`
        : nameBn || nameEn;
    if (part && parts[parts.length - 1] !== part) parts.push(part);
  }
  return parts.join(", ");
}

function telegramPrice(details: TelegramListingDetails): string {
  if (details.price <= 0) return "Free (৳০)";
  const price = `৳${bnDigits(details.price)}`;
  return details.originalPrice && details.originalPrice > details.price
    ? `${price} (Original: ৳${bnDigits(details.originalPrice)})`
    : price;
}

function telegramCondition(condition: string): string {
  if (condition === "NEW") return "New";
  if (condition === "FAIR") return "Fair";
  if (condition === "GOOD") return "Good";
  return condition || "Not specified";
}

function telegramCategory(details: TelegramListingDetails): string {
  const en = details.categoryEn.trim();
  const bn = details.categoryBn.trim();
  return en && bn && en !== bn ? `${en} (${bn})` : en || bn || "General";
}

function telegramModule(module: string): string {
  return moduleMetaByEnum(module)?.labelEn ?? module;
}

function telegramPostedAt(date: Date): string {
  return `${new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date)} (Asia/Dhaka)`;
}

function fitTelegramDescription(
  lines: string[],
  description: string,
  maxLength: number,
): string {
  const base = lines.join("\n");
  const cleanDescription = description.replace(/\s+/g, " ").trim();
  if (!cleanDescription) return truncateTelegramText(base, maxLength);
  const label = "\n\nDescription:\n";
  const available = maxLength - base.length - label.length;
  if (available < 24) return truncateTelegramText(base, maxLength);
  return `${base}${label}${truncateTelegramText(cleanDescription, available)}`;
}

/** Full-information admin review message. Seller identity is only
 *  included when includeSeller is true; callers must pass false if
 *  the review target is the public channel fallback. */
export function buildTelegramReviewMessage(
  details: TelegramListingDetails,
  options: { includeSeller?: boolean; maxLength?: number } = {},
): string {
  const lines = [
    "🆕 New Listing Pending Review",
    "",
    `Title: ${truncateTelegramText(details.title, 180)}`,
    `Price: ${telegramPrice(details)}`,
    `Area: ${truncateTelegramText(formatTelegramArea(details.areaChain), 300)}`,
    `Category: ${truncateTelegramText(telegramCategory(details), 120)}`,
    `Module: ${telegramModule(details.module)}`,
    `Condition: ${telegramCondition(details.condition)}`,
  ];
  if (options.includeSeller !== false) {
    lines.push(`Seller: ${truncateTelegramText(details.sellerName, 100)}`);
  }
  lines.push(
    `Posted: ${telegramPostedAt(details.createdAt)}`,
    `Photos: ${details.photoCount}`,
    `Video: ${details.youtubeVideoId ? "Yes" : "No"}`,
  );
  return fitTelegramDescription(
    lines,
    details.description,
    options.maxLength ?? 4096,
  );
}

/** The review message after an Accept/Deny decision. It keeps the
 *  product information visible under the outcome. */
export function buildTelegramDecisionMessage(
  details: TelegramListingDetails,
  approved: boolean,
  options: { includeSeller?: boolean; maxLength?: number } = {},
): string {
  const body = buildTelegramReviewMessage(details, {
    includeSeller: options.includeSeller,
    maxLength: options.maxLength ?? 4096,
  });
  return body.replace(
    "🆕 New Listing Pending Review",
    approved ? "✅ Listing Accepted" : "❌ Listing Denied",
  );
}

/** Public channel post. Public information only: never seller name,
 *  phone or exact address. Detailed area is the public hierarchy. */
export function buildTelegramChannelMessage(
  details: TelegramListingDetails,
  maxLength = 4096,
): string {
  const lines = [
    "🆕 New Listing on HatBodol",
    "",
    `Title: ${truncateTelegramText(details.title, 180)}`,
    `Price: ${telegramPrice(details)}`,
    `Area: ${truncateTelegramText(formatTelegramArea(details.areaChain), 300)}`,
    `Category: ${truncateTelegramText(telegramCategory(details), 120)}`,
    `Module: ${telegramModule(details.module)}`,
    `Condition: ${telegramCondition(details.condition)}`,
    `Photos: ${details.photoCount}`,
    `Video: ${details.youtubeVideoId ? "Yes" : "No"}`,
  ];
  return fitTelegramDescription(lines, details.description, maxLength);
}

export function telegramWatchVideoUrl(
  youtubeVideoId: string | null,
): string {
  return youtubeVideoId
    ? `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeVideoId)}`
    : "";
}

function telegramLinkButtons(
  viewUrl: string,
  youtubeVideoId: string | null,
): Record<string, unknown>[] {
  const buttons: Record<string, unknown>[] = [];
  if (viewUrl) buttons.push({ text: "👁 View Product", url: viewUrl });
  const watchUrl = telegramWatchVideoUrl(youtubeVideoId);
  if (watchUrl) buttons.push({ text: "▶ Watch Video", url: watchUrl });
  return buttons;
}

/** Professional English review keyboard. The link row is omitted
 *  entirely when neither a public product URL nor a video exists. */
export function buildTelegramReviewKeyboard(options: {
  listingId: string;
  viewUrl?: string;
  youtubeVideoId?: string | null;
}): Record<string, unknown> {
  const rows: Record<string, unknown>[][] = [
    [
      { text: "✅ Accept", callback_data: `approve:${options.listingId}` },
      { text: "❌ Deny", callback_data: `decline:${options.listingId}` },
    ],
  ];
  const links = telegramLinkButtons(
    options.viewUrl ?? "",
    options.youtubeVideoId ?? null,
  );
  if (links.length > 0) rows.push(links);
  return { inline_keyboard: rows };
}

export function buildTelegramChannelKeyboard(options: {
  viewUrl?: string;
  youtubeVideoId?: string | null;
}): Record<string, unknown> | undefined {
  const links = telegramLinkButtons(
    options.viewUrl ?? "",
    options.youtubeVideoId ?? null,
  );
  return links.length > 0 ? { inline_keyboard: [links] } : undefined;
}

async function telegramCall(
  token: string,
  method: string,
  body: Record<string, unknown>,
): Promise<TelegramApiResult> {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => null)) as TelegramApiResult | null;
  if (!data) return { ok: false, description: "Empty response from Telegram" };
  return data;
}

export interface TelegramSendResult {
  ok: boolean;
  messageId: number | null;
  description: string;
}

export async function sendTelegramMessageDetailed(
  chatId: string,
  text: string,
  replyMarkup?: Record<string, unknown>,
): Promise<TelegramSendResult> {
  const cfg = await getTelegramConfig();
  if (cfg.configError) {
    return { ok: false, messageId: null, description: cfg.configError };
  }
  if (!cfg.token || !chatId) {
    return {
      ok: false,
      messageId: null,
      description: "Telegram bot token or chat/channel ID is not configured.",
    };
  }
  try {
    const data = await telegramCall(cfg.token, "sendMessage", {
      chat_id: chatId,
      text,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    });
    return {
      ok: data.ok,
      messageId: data.ok ? (data.result?.message_id ?? null) : null,
      description:
        data.description ??
        (data.ok ? "Message sent." : "Telegram rejected the message."),
    };
  } catch (error) {
    return {
      ok: false,
      messageId: null,
      description:
        error instanceof Error
          ? `Could not reach Telegram: ${error.message}`
          : "Could not reach Telegram.",
    };
  }
}

/** Send a message with Approve / Decline buttons. Returns the
 *  Telegram message id, or null when nothing was sent. */
export async function sendTelegramMessage(
  chatId: string,
  text: string,
  replyMarkup?: Record<string, unknown>,
): Promise<number | null> {
  return (await sendTelegramMessageDetailed(chatId, text, replyMarkup)).messageId;
}

/** Send a photo with a caption. Returns the Telegram message id,
 *  or null when nothing was sent. */
export async function sendTelegramPhotoDetailed(
  chatId: string,
  photoUrl: string,
  caption: string,
  replyMarkup?: Record<string, unknown>,
): Promise<TelegramSendResult> {
  const cfg = await getTelegramConfig();
  if (cfg.configError) {
    return { ok: false, messageId: null, description: cfg.configError };
  }
  if (!cfg.token || !chatId) {
    return {
      ok: false,
      messageId: null,
      description: "Telegram bot token or chat/channel ID is not configured.",
    };
  }
  try {
    const data = await telegramCall(cfg.token, "sendPhoto", {
      chat_id: chatId,
      photo: photoUrl,
      caption,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    });
    return {
      ok: data.ok,
      messageId: data.ok ? (data.result?.message_id ?? null) : null,
      description:
        data.description ??
        (data.ok ? "Photo sent." : "Telegram rejected the photo."),
    };
  } catch (error) {
    return {
      ok: false,
      messageId: null,
      description:
        error instanceof Error
          ? `Could not reach Telegram: ${error.message}`
          : "Could not reach Telegram.",
    };
  }
}

export async function sendTelegramPhoto(
  chatId: string,
  photoUrl: string,
  caption: string,
  replyMarkup?: Record<string, unknown>,
): Promise<number | null> {
  return (await sendTelegramPhotoDetailed(chatId, photoUrl, caption, replyMarkup))
    .messageId;
}

export interface TelegramEditResult {
  ok: boolean;
  description: string;
}

/** Edit a message sent earlier (used after Accept / Deny). Photo
 *  messages need editMessageCaption; text messages need
 *  editMessageText. When the caller does not know which kind the
 *  original message was, try text first and then caption so older
 *  review messages still update. The empty inline keyboard removes
 *  the decision buttons. */
export async function editTelegramMessageDetailed(
  chatId: string,
  messageId: number,
  text: string,
  options: { isPhoto?: boolean } = {},
): Promise<TelegramEditResult> {
  const cfg = await getTelegramConfig();
  if (cfg.configError) return { ok: false, description: cfg.configError };
  if (!cfg.token || !chatId) {
    return {
      ok: false,
      description: "Telegram bot token or chat/channel ID is not configured.",
    };
  }
  const attempts =
    options.isPhoto === true
      ? ["editMessageCaption"]
      : options.isPhoto === false
        ? ["editMessageText"]
        : ["editMessageText", "editMessageCaption"];
  let lastDescription = "Telegram rejected the message edit.";
  for (const method of attempts) {
    try {
      const data = await telegramCall(cfg.token, method, {
        chat_id: chatId,
        message_id: messageId,
        ...(method === "editMessageCaption"
          ? { caption: truncateTelegramText(text, 1024) }
          : { text: truncateTelegramText(text, 4096) }),
        reply_markup: { inline_keyboard: [] },
      });
      if (data.ok) {
        return {
          ok: true,
          description: data.description ?? "Telegram message updated.",
        };
      }
      lastDescription = data.description ?? lastDescription;
    } catch (error) {
      lastDescription =
        error instanceof Error
          ? `Could not reach Telegram: ${error.message}`
          : "Could not reach Telegram.";
    }
  }
  return { ok: false, description: lastDescription };
}

export async function editTelegramMessage(
  chatId: string,
  messageId: number,
  text: string,
  options: { isPhoto?: boolean } = {},
): Promise<boolean> {
  return (await editTelegramMessageDetailed(chatId, messageId, text, options))
    .ok;
}

/** Dismiss the loading spinner on a tapped inline button. */
export async function answerTelegramCallback(
  callbackQueryId: string,
  text?: string,
): Promise<void> {
  const cfg = await getTelegramConfig();
  if (!cfg.token || !callbackQueryId) return;
  try {
    await telegramCall(cfg.token, "answerCallbackQuery", {
      callback_query_id: callbackQueryId,
      ...(text ? { text } : {}),
    });
  } catch {
    // Never fail the webhook because the answer failed.
  }
}

/** Load every field the Telegram review/channel messages need,
 *  including the full Area > Upazila/Thana > District > Division
 *  chain. Seller name is loaded for the admin review message; the
 *  channel builder never renders it. */
export async function getTelegramListingDetails(
  listingId: string,
): Promise<TelegramListingDetails | null> {
  const listing = (await db.listing.findUnique({
    where: { id: listingId },
    select: {
      id: true,
      status: true,
      sellerId: true,
      title: true,
      price: true,
      originalPrice: true,
      description: true,
      module: true,
      condition: true,
      youtubeVideoId: true,
      createdAt: true,
      category: { select: { labelBn: true, labelEn: true } },
      area: {
        select: {
          id: true,
          parentId: true,
          level: true,
          nameBn: true,
          nameEn: true,
        },
      },
      seller: { select: { name: true, firstName: true, displayName: true } },
      images: {
        orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }],
        select: { url: true },
      },
    },
  })) as
    | {
        id: string;
        status: string;
        sellerId: string;
        title: string;
        price: number;
        originalPrice: number | null;
        description: string;
        module: string;
        condition: string;
        youtubeVideoId: string | null;
        createdAt: Date;
        category: { labelBn: string; labelEn: string };
        area: {
          id: string;
          parentId: string | null;
          level: string;
          nameBn: string;
          nameEn: string;
        };
        seller: {
          name: string | null;
          firstName: string | null;
          displayName?: string | null;
        };
        images: { url: string }[];
      }
    | null;
  if (!listing) return null;

  const areaChain: TelegramAreaNode[] = [];
  let area: {
    id: string;
    parentId: string | null;
    level: string;
    nameBn: string;
    nameEn: string;
  } | null = listing.area;
  const seen = new Set<string>();
  while (area && !seen.has(area.id) && areaChain.length < 10) {
    seen.add(area.id);
    areaChain.push({
      level: area.level,
      nameBn: area.nameBn,
      nameEn: area.nameEn,
    });
    if (!area.parentId) break;
    area = (await db.addressNode.findUnique({
      where: { id: area.parentId },
      select: {
        id: true,
        parentId: true,
        level: true,
        nameBn: true,
        nameEn: true,
      },
    })) as typeof area;
  }

  return {
    id: listing.id,
    status: listing.status,
    sellerId: listing.sellerId,
    title: listing.title,
    price: listing.price,
    originalPrice: listing.originalPrice,
    description: listing.description,
    module: listing.module,
    categoryBn: listing.category.labelBn,
    categoryEn: listing.category.labelEn,
    condition: listing.condition,
    areaChain,
    sellerName:
      effectiveFullName(listing.seller) || "Unknown seller",
    createdAt: listing.createdAt,
    photoCount: listing.images.length,
    coverUrl: listing.images[0]?.url ?? "",
    youtubeVideoId: listing.youtubeVideoId,
  };
}

async function telegramProductUrl(listingId: string): Promise<string> {
  const siteUrl = await getSiteUrl();
  return siteUrl ? `${siteUrl}/listing/${listingId}` : "";
}

/** Send once with the View Product button; if Telegram rejects it
 *  over the button URL (or the base is not public HTTPS and the
 *  send fails at all), retry once without View Product so the
 *  message still arrives, and record a diagnostic telling the
 *  admin to set a public site URL. */
async function sendWithViewFallback(
  viewUrl: string,
  send: (withView: boolean) => Promise<TelegramSendResult>,
): Promise<TelegramSendResult> {
  const first = await send(true);
  if (first.ok || !viewUrl) return first;
  const urlRejected =
    /url|button|inline|keyboard|http/i.test(first.description) ||
    !isPublicHttpsUrl(viewUrl);
  if (!urlRejected) return first;
  const second = await send(false);
  const note =
    `View Product button was removed after Telegram rejected its URL (${first.description}). ` +
    "Set a public site URL in Site Settings, Telegram section (deployed domain or tunnel URL).";
  await recordTelegramEvent(false, "view_button_removed", note, { viewUrl });
  return second.ok
    ? { ...second, description: `${second.description} ${note}` }
    : second;
}

/** Notify the admin chat/group that a listing is waiting for
 *  review. The cover photo is the message banner when Telegram can
 *  fetch it; otherwise, and if the photo send fails, the same full
 *  information goes as a text message. Returns false (never
 *  throws) when Telegram is unconfigured or unreachable. */
export async function notifyListingForReview(
  listingId: string,
): Promise<boolean> {
  try {
    const cfg = await getTelegramConfig();
    const target = telegramTargetChat(cfg);
    if (cfg.configError || !cfg.token || !target) {
      await recordTelegramEvent(
        false,
        "review_notification",
        cfg.configError || "Telegram bot token or review chat ID is not configured.",
      );
      return false;
    }
    const details = await getTelegramListingDetails(listingId);
    if (!details) {
      await recordTelegramEvent(
        false,
        "review_notification",
        "Listing was not found for the Telegram review message.",
      );
      return false;
    }
    // Seller identity belongs only in the admin review chat. If the
    // configured target is the public channel fallback, omit it.
    const includeSeller = Boolean(cfg.chatId && target !== cfg.channelId);
    const viewUrl = await telegramProductUrl(details.id);
    const coverUrl = isPublicHttpsUrl(details.coverUrl)
      ? details.coverUrl
      : "";
    let sentAsPhoto = Boolean(coverUrl);
    const sendReview = async (withView: boolean) => {
      const replyMarkup = buildTelegramReviewKeyboard({
        listingId: details.id,
        viewUrl: withView ? viewUrl : "",
        youtubeVideoId: details.youtubeVideoId,
      });
      let result = coverUrl
        ? await sendTelegramPhotoDetailed(
            target,
            coverUrl,
            buildTelegramReviewMessage(details, {
              includeSeller,
              maxLength: 1024,
            }),
            replyMarkup,
          )
        : await sendTelegramMessageDetailed(
            target,
            buildTelegramReviewMessage(details, {
              includeSeller,
              maxLength: 4096,
            }),
            replyMarkup,
          );
      sentAsPhoto = Boolean(coverUrl);
      if (!result.ok && coverUrl) {
        sentAsPhoto = false;
        const photoError = result.description;
        result = await sendTelegramMessageDetailed(
          target,
          buildTelegramReviewMessage(details, {
            includeSeller,
            maxLength: 4096,
          }),
          replyMarkup,
        );
        if (result.ok) {
          result = {
            ...result,
            description: `Cover photo failed (${photoError}); text review message sent.`,
          };
        }
      }
      return result;
    };
    const result = await sendWithViewFallback(viewUrl, sendReview);
    await recordTelegramEvent(
      result.ok,
      "review_notification",
      result.description,
      {
        listingId: details.id,
        chatId: target,
        messageId: result.messageId,
        isPhoto: sentAsPhoto,
        includeSeller,
      },
    );
    return result.ok;
  } catch (error) {
    await recordTelegramEvent(
      false,
      "review_notification",
      error instanceof Error ? error.message : "Unknown Telegram error.",
    );
    return false;
  }
}

/** Send a TEST message with the same English Accept / Deny and
 *  View Product buttons as a real pending-post notification,
 *  clearly labelled as a test. The buttons carry listing id
 *  "test"; the webhook answers them without touching any listing. */
export async function sendTelegramTest(): Promise<TelegramSendResult> {
  try {
    const cfg = await getTelegramConfig();
    const target = telegramTargetChat(cfg);
    if (cfg.configError || !cfg.token || !target) {
      const description =
        cfg.configError ||
        "Telegram bot token or review chat/channel ID is not configured.";
      await recordTelegramEvent(false, "test_message", description);
      return { ok: false, messageId: null, description };
    }
    const text = [
      "🧪 Test Message: HatBodol Telegram Bot",
      "",
      "This is a test of the review message format and buttons.",
      "No listing will be changed.",
      "",
      "Title: (Test) Example Book",
      "Price: Free (৳০)",
      "Area: কাচিঝুলি (Kachijhuli), ময়মনসিংহ সদর (Mymensingh Sadar), ময়মনসিংহ (Mymensingh), ময়মনসিংহ বিভাগ (Mymensingh Division)",
      "Category: HSC",
      "Module: Used Books",
      "Condition: Good",
      "Photos: 0",
      "Video: No",
    ].join("\n");
    const siteUrl = await getSiteUrl();
    const result = await sendWithViewFallback(siteUrl, (withView) =>
      sendTelegramMessageDetailed(
        target,
        text,
        buildTelegramReviewKeyboard({
          listingId: "test",
          viewUrl: withView ? siteUrl : "",
        }),
      ),
    );
    await recordTelegramEvent(result.ok, "test_message", result.description);
    return result;
  } catch (error) {
    const description =
      error instanceof Error ? error.message : "Unknown Telegram error.";
    await recordTelegramEvent(false, "test_message", description);
    return { ok: false, messageId: null, description };
  }
}

/** The test message, rewritten after a button tap. */
export function testDecisionText(approved: boolean): string {
  return [
    "🧪 Test Message: Button Check Complete",
    "",
    approved ? "Pressed: ✅ Accept" : "Pressed: ❌ Deny",
    "No listing was changed.",
  ].join("\n");
}

/** Update the original Telegram review message after a decision
 *  made on the website (admin review list or listing detail bar).
 *  The chat/message identifiers are read from the audit record made
 *  when the review notification was sent, so no schema change is
 *  needed. Older notifications without those identifiers simply
 *  have nothing to update. */
export async function updateTelegramReviewDecisionMessage(
  listingId: string,
  approved: boolean,
): Promise<boolean> {
  try {
    const rows = (await db.auditLog.findMany({
      where: {
        action: "telegram.success",
        entityType: "Telegram",
        entityId: "review_notification",
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { details: true },
    })) as { details: unknown }[];
    const match = rows
      .map((row) => row.details as Record<string, unknown> | null)
      .find(
        (details) =>
          details?.listingId === listingId &&
          typeof details.chatId === "string" &&
          typeof details.messageId === "number",
      );
    if (!match) return false;
    const details = await getTelegramListingDetails(listingId);
    if (!details) return false;
    const chatId = String(match.chatId);
    const messageId = Number(match.messageId);
    const isPhoto =
      typeof match.isPhoto === "boolean" ? match.isPhoto : undefined;
    const edited = await editTelegramMessageDetailed(
      chatId,
      messageId,
      buildTelegramDecisionMessage(details, approved, {
        includeSeller: match.includeSeller === true,
        maxLength: isPhoto ? 1024 : 4096,
      }),
      { isPhoto },
    );
    await recordTelegramEvent(
      edited.ok,
      "message_edit",
      edited.description,
      { listingId, chatId, messageId, isPhoto: isPhoto ?? null },
    );
    return edited.ok;
  } catch (error) {
    await recordTelegramEvent(
      false,
      "message_edit",
      error instanceof Error ? error.message : "Unknown Telegram error.",
      { listingId },
    );
    return false;
  }
}

/** Post an approved (ACTIVE) listing to the configured Telegram
 *  channel. PUBLIC info only: cover photo, full public product
 *  information, detailed area, View Product and Watch Video. No
 *  seller name, phone or exact address, ever. A bad cover photo
 *  falls back to a text post so approval never loses the post. */
export async function postListingToChannel(
  listingId: string,
): Promise<boolean> {
  try {
    const cfg = await getTelegramConfig();
    if (cfg.configError || !cfg.token || !cfg.channelId) {
      if (cfg.configError) {
        await recordTelegramEvent(false, "channel_post", cfg.configError);
      }
      return false;
    }
    const enabled = toBool(
      await getSetting<unknown>(
        "TECHNICAL",
        "telegram_channel_enabled",
        false,
      ),
    );
    if (!enabled) return false;
    const details = await getTelegramListingDetails(listingId);
    if (!details || details.status !== "ACTIVE") return false;
    const viewUrl = await telegramProductUrl(details.id);
    const coverUrl = isPublicHttpsUrl(details.coverUrl)
      ? details.coverUrl
      : "";
    const sendChannel = async (withView: boolean) => {
      const replyMarkup = buildTelegramChannelKeyboard({
        viewUrl: withView ? viewUrl : "",
        youtubeVideoId: details.youtubeVideoId,
      });
      let result = coverUrl
        ? await sendTelegramPhotoDetailed(
            cfg.channelId,
            coverUrl,
            buildTelegramChannelMessage(details, 1024),
            replyMarkup,
          )
        : await sendTelegramMessageDetailed(
            cfg.channelId,
            buildTelegramChannelMessage(details, 4096),
            replyMarkup,
          );
      if (!result.ok && coverUrl) {
        const photoError = result.description;
        result = await sendTelegramMessageDetailed(
          cfg.channelId,
          buildTelegramChannelMessage(details, 4096),
          replyMarkup,
        );
        if (result.ok) {
          result = {
            ...result,
            description: `Cover photo failed (${photoError}); text channel post sent.`,
          };
        }
      }
      return result;
    };
    const result = await sendWithViewFallback(viewUrl, sendChannel);
    await recordTelegramEvent(result.ok, "channel_post", result.description);
    return result.ok;
  } catch (error) {
    await recordTelegramEvent(
      false,
      "channel_post",
      error instanceof Error ? error.message : "Unknown Telegram error.",
    );
    return false;
  }
}

export interface TelegramWebhookInfo {
  url: string | null;
  pending_update_count: number | null;
  last_error_message: string | null;
}

/** Current webhook state from Telegram's getWebhookInfo. Nulls
 *  when the bot is unconfigured or Telegram cannot be reached. */
export async function getTelegramWebhookInfo(): Promise<
  TelegramWebhookInfo & { ok: boolean; description?: string }
> {
  const empty: TelegramWebhookInfo = {
    url: null,
    pending_update_count: null,
    last_error_message: null,
  };
  try {
    const cfg = await getTelegramConfig();
    if (cfg.configError) {
      return { ...empty, ok: false, description: cfg.configError };
    }
    if (!cfg.token) {
      return {
        ...empty,
        ok: false,
        description: "Telegram bot token is not configured.",
      };
    }
    const data = await telegramCall(cfg.token, "getWebhookInfo", {});
    if (!data.ok || !data.result) {
      return {
        ...empty,
        ok: false,
        description: data.description ?? undefined,
      };
    }
    return {
      url: data.result.url ?? null,
      pending_update_count: data.result.pending_update_count ?? null,
      last_error_message: data.result.last_error_message ?? null,
      ok: true,
    };
  } catch (error) {
    return {
      ...empty,
      ok: false,
      description:
        error instanceof Error
          ? `Could not reach Telegram: ${error.message}`
          : "Could not reach Telegram.",
    };
  }
}

/** Register the webhook URL with Telegram, sending the stored
 *  webhook secret as secret_token when one is set. Returns
 *  Telegram's ok flag and description; never throws. */
export async function setTelegramWebhook(
  url: string,
): Promise<{ ok: boolean; description?: string }> {
  try {
    const cfg = await getTelegramConfig();
    if (cfg.configError) return { ok: false, description: cfg.configError };
    if (!cfg.token) {
      return { ok: false, description: "Telegram বট টোকেন সেট করা নেই।" };
    }
    if (!isPublicHttpsUrl(url)) {
      return {
        ok: false,
        description:
          "Webhook URL must be a public HTTPS URL. Telegram cannot reach localhost or a private network address.",
      };
    }
    const data = await telegramCall(cfg.token, "setWebhook", {
      url,
      ...(cfg.webhookSecret
        ? { secret_token: cfg.webhookSecret }
        : {}),
    });
    await recordTelegramEvent(
      data.ok,
      "set_webhook",
      data.description ?? (data.ok ? "Webhook set." : "Telegram rejected the webhook."),
    );
    return { ok: data.ok, description: data.description };
  } catch (error) {
    const description =
      error instanceof Error
        ? `Telegram-এ সংযোগ করা যায়নি: ${error.message}`
        : "Telegram-এ সংযোগ করা যায়নি।";
    await recordTelegramEvent(false, "set_webhook", description);
    return { ok: false, description };
  }
}
