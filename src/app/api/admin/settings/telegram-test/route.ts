// HatBodol — Telegram test message. Super Admin only.
// POST /api/admin/settings/telegram-test — sends a test message
// with the same Approve / Decline buttons as a real pending-post
// notification, clearly labelled as a test, to the configured
// chat / channel. The buttons carry listing id "test", so tapping
// them changes no listing (see the webhook).

import { adminSession } from "@/lib/admin-guard";
import {
  getTelegramConfig,
  isTelegramConfigured,
  sendTelegramTest,
} from "@/lib/telegram";

export async function POST() {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  const cfg = await getTelegramConfig();
  if (cfg.configError) {
    return Response.json({ error: cfg.configError }, { status: 500 });
  }
  if (!isTelegramConfigured(cfg)) {
    return Response.json(
      {
        error:
          "Telegram সেট করা নেই। প্রথমে বট টোকেন আর চ্যাট / চ্যানেল আইডি সেভ করুন।",
      },
      { status: 400 },
    );
  }
  const result = await sendTelegramTest();
  if (!result.ok) {
    return Response.json(
      {
        error: `Telegram-এ মেসেজ পাঠানো যায়নি: ${result.description}`,
        description: result.description,
      },
      { status: 502 },
    );
  }
  return Response.json({
    ok: true,
    messageId: result.messageId,
    description: result.description,
  });
}
