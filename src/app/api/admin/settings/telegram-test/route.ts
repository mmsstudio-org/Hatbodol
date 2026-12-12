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
  if (!isTelegramConfigured(cfg)) {
    return Response.json(
      {
        error:
          "Telegram সেট করা নেই। প্রথমে বট টোকেন আর চ্যাট / চ্যানেল আইডি দিন।",
      },
      { status: 400 },
    );
  }
  const messageId = await sendTelegramTest();
  if (messageId === null) {
    return Response.json(
      { error: "Telegram-এ মেসেজ পাঠানো যায়নি। টোকেন ও আইডি যাচাই করুন।" },
      { status: 500 },
    );
  }
  return Response.json({ ok: true, messageId });
}
