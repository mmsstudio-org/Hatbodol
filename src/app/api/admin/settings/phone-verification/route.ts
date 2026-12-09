// HatBodol — phone verification toggle. Super Admin only.
// GET /api/admin/settings/phone-verification — { required: boolean }.
// PATCH /api/admin/settings/phone-verification { required: boolean }.
// When ON, a saved phone must be verified before it counts as
// verified (L1). When OFF (default), a saved phone just works.

import { currentRole, currentUser } from "@/auth";
import db from "@/lib/db";
import {
  isPhoneVerificationRequired,
  setSettingValue,
} from "@/lib/site-settings";

export async function GET() {
  const role = await currentRole();
  if (role !== "SUPER_ADMIN") {
    return Response.json({ error: "Super Admin only" }, { status: 403 });
  }
  return Response.json({ required: await isPhoneVerificationRequired() });
}

export async function PATCH(request: Request) {
  const role = await currentRole();
  if (role !== "SUPER_ADMIN") {
    return Response.json({ error: "Super Admin only" }, { status: 403 });
  }
  const admin = await currentUser();
  if (!admin?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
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
