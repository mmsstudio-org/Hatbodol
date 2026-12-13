// HatBodol — Telegram webhook status. Super Admin only.
// GET /api/admin/settings/telegram-webhook-status — calls
//   Telegram's getWebhookInfo and returns { url,
//   pending_update_count, last_error_message } (nulls when the bot
//   is unconfigured or Telegram cannot be reached), plus
//   default_url (NEXTAUTH_URL + /api/telegram/webhook, or null)
//   so the settings UI can prefill the webhook URL field.

import { adminSession } from "@/lib/admin-guard";
import {
  getDefaultWebhookUrl,
  getTelegramConfig,
  getTelegramDiagnostics,
  getSiteUrl,
  getTelegramWebhookInfo,
  isLocalSiteUrl,
  isPublicHttpsUrl,
  isTelegramConfigured,
} from "@/lib/telegram";

export async function GET() {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  const [info, defaultUrl, cfg, diagnostics, linkBase] = await Promise.all([
    getTelegramWebhookInfo(),
    getDefaultWebhookUrl(),
    getTelegramConfig(),
    getTelegramDiagnostics(),
    getSiteUrl(),
  ]);
  return Response.json({
    ok: info.ok,
    configured: isTelegramConfigured(cfg),
    config_error: cfg.configError || null,
    description: info.description ?? null,
    url: info.url,
    url_is_public: info.url ? isPublicHttpsUrl(info.url) : null,
    pending_update_count: info.pending_update_count,
    last_error_message: info.last_error_message,
    default_url: defaultUrl || null,
    default_url_is_public: defaultUrl ? isPublicHttpsUrl(defaultUrl) : null,
    last_failure: diagnostics.lastFailure,
    last_success: diagnostics.lastSuccess,
    link_base: linkBase || null,
    link_base_is_local: linkBase ? isLocalSiteUrl(linkBase) : null,
  });
}
