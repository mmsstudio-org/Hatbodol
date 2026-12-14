// HatBodol — one-click Telegram webhook setup. Super Admin only.
// POST /api/admin/settings/telegram-set-webhook { url? } — calls
//   Telegram's setWebhook with the given URL (or the stored
//   telegram_webhook_url setting, or NEXTAUTH_URL +
//   /api/telegram/webhook when both are empty), sending the stored
//   telegram_webhook_secret as secret_token when one is set. On
//   success the effective URL is also saved back into the
//   telegram_webhook_url setting, so the field and the status
//   display agree even if the admin never pressed Save. No
//   Postman / curl needed any more.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import { getSetting, setSettingValue } from "@/lib/site-settings";
import {
  getDefaultWebhookUrl,
  getTelegramConfig,
  isPublicHttpsUrl,
  setTelegramWebhook,
} from "@/lib/telegram";

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  let body: { url?: unknown };
  try {
    body = (await request.json()) as { url?: unknown };
  } catch {
    body = {};
  }
  const provided =
    typeof body.url === "string" ? body.url.trim() : "";
  const stored = await getSetting<string>(
    "TECHNICAL",
    "telegram_webhook_url",
    "",
  );
  const fallback = await getDefaultWebhookUrl();
  const url = provided || stored.trim() || fallback;
  if (!url) {
    return Response.json(
      {
        error:
          "ওয়েবহুক URL দিন। প্রথমে NEXTAUTH_URL সেট করুন অথবা এখানে URL লিখুন।",
      },
      { status: 400 },
    );
  }
  if (!isPublicHttpsUrl(url)) {
    return Response.json(
      {
        error:
          "ওয়েবহুক URL public https:// হতে হবে। Telegram localhost বা private network address-এ পৌঁছাতে পারে না। Tunnel বা deployed domain ব্যবহার করুন।",
      },
      { status: 400 },
    );
  }
  const cfg = await getTelegramConfig();
  if (cfg.configError) {
    return Response.json({ error: cfg.configError }, { status: 500 });
  }
  if (!cfg.token) {
    return Response.json(
      { error: "Telegram বট টোকেন সেট করা নেই।" },
      { status: 400 },
    );
  }
  const result = await setTelegramWebhook(url);
  if (!result.ok) {
    return Response.json(
      { error: result.description ?? "ওয়েবহুক সেট করা যায়নি।" },
      { status: 502 },
    );
  }
  if (url !== stored.trim()) {
    await setSettingValue(
      "TECHNICAL",
      "telegram_webhook_url",
      url,
      gate.session.user.id,
      false,
    );
  }
  return Response.json({
    ok: true,
    url,
    description: result.description ?? null,
  });
}
