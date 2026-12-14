// HatBodol — small helpers for the admin settings page.
// Split out of AdminSettings.tsx.

import { isValidTiptapDoc } from "@/lib/blog";

/** A stored donation-instruction value as a Tiptap document for
 *  the editor. Stored values are Tiptap JSON; anything else opens
 *  as an empty document. */
export function richTextFromStored(value: string): Record<string, unknown> {
  const empty = { type: "doc", content: [{ type: "paragraph" }] };
  if (!value) return empty;
  try {
    const parsed: unknown = JSON.parse(value);
    if (isValidTiptapDoc(parsed)) return parsed;
  } catch {
    // Not JSON: open empty.
  }
  return empty;
}
export const COLOR_KEYS = new Set(["colour_accent", "colour_bg"]);

export interface TelegramWebhookStatus {
  ok: boolean;
  configured: boolean;
  config_error: string | null;
  description: string | null;
  url: string | null;
  url_is_public: boolean | null;
  pending_update_count: number | null;
  last_error_message: string | null;
  default_url: string | null;
  default_url_is_public: boolean | null;
  last_failure: { message: string; at: string } | null;
  last_success: { message: string; at: string } | null;
  link_base: string | null;
  link_base_is_local: boolean | null;
}

export function isLocalOrPrivateUrl(value: string): boolean {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return (
      host === "localhost" ||
      host.endsWith(".localhost") ||
      host.endsWith(".local") ||
      host === "::1" ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    );
  } catch {
    return false;
  }
}
