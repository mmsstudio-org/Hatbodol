// HatBodol — Relay-compatible SMS gateway settings test.
// POST /api/admin/settings/sms-test { phone } — technical
// permission only. Sends one real test SMS server-side and returns
// the typed result plus the gateway message for admin diagnostics.

import { adminSession } from "@/lib/admin-guard";
import { normalizePhone } from "@/lib/phone";
import { getSetting } from "@/lib/site-settings";
import { getSmsConfig, sendSms } from "@/lib/sms";

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  let body: { phone?: unknown };
  try {
    body = (await request.json()) as { phone?: unknown };
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const phone =
    typeof body.phone === "string" ? normalizePhone(body.phone) : null;
  if (!phone) {
    return Response.json(
      {
        error:
          "সঠিক ফোন নম্বর দিন, যেমন 01XXXXXXXXX। / Enter a valid phone number, like 01XXXXXXXXX.",
      },
      { status: 400 },
    );
  }
  const config = await getSmsConfig();
  if (!config.configured) {
    return Response.json(
      {
        error:
          "SMS gateway সেট করা নেই। প্রথমে Base URL, Send path ও Bearer key দিন। / SMS gateway is not configured. Add the base URL, send path and bearer key first.",
      },
      { status: 400 },
    );
  }
  const siteTitle = await getSetting<string>("BASIC", "site_title_bn", "হাতবদল");
  const result = await sendSms(
    phone,
    `${siteTitle} থেকে টেস্ট SMS পাঠানো হয়েছে। SMS gateway ঠিকমতো কাজ করছে।`,
  );
  return Response.json({
    ok: result.ok,
    reason: result.reason,
    message: result.rawMessage,
    messageId: result.messageId,
    status: result.status,
    httpStatus: result.httpStatus,
  });
}
