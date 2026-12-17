// HatBadal — Telegram message and keyboard builders (pure).
// Split out of src/lib/telegram.ts; behaviour unchanged.

import { moduleMetaByEnum } from "@/lib/modules";
import { bnDigits } from "./config";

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

export function truncateTelegramText(value: string, maxLength: number): string {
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
    "🆕 New Listing on HatBadal",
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
