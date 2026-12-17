// HatBadal — phone verification toggle. Site Settings technical
// permission (Super Admin or a granted role); saving needs the
// 15-minute TOTP window like every settings save.
// GET /api/admin/settings/phone-verification — { required: boolean }.
// PATCH /api/admin/settings/phone-verification { required: boolean }.
// When ON, a saved phone must be verified before it counts as
// phone verified. When OFF (default), a saved phone just works.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import {
  isPhoneVerificationRequired,
  setSettingValue,
} from "@/lib/site-settings";

export async function GET() {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  return Response.json({ required: await isPhoneVerificationRequired() });
}

export async function PATCH(request: Request) {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  const admin = gate.session.user;
  const sensitive = await sensitiveGate(admin.id);
  if (sensitive) return sensitive;
  let body: { required?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body.required !== "boolean") {
    return Response.json({ error: "required must be boolean" }, { status: 400 });
  }
  await setSettingValue(
    "TECHNICAL",
    "phone_verification_required",
    body.required,
    admin.id,
  );
  await db.auditLog.create({
    data: {
      actorId: admin.id,
      action: "phone.verification.toggle",
      entityType: "SiteSetting",
      entityId: "phone_verification_required",
      details: { required: body.required },
    },
  });
  return Response.json({ required: body.required });
}
