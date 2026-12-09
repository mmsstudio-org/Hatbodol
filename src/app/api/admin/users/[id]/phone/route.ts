// HatBodol — admin phone controls for one user. Super Admin only.
// PATCH /api/admin/users/[id]/phone { verified: true } — mark the
//   user's phone verified (used until SMS OTP exists).
// DELETE /api/admin/users/[id]/phone — unbind the phone ("Remove phone
//   number"), e.g. after a phone_misuse report. 404 when no phone.

import { currentRole, currentUser } from "@/auth";
import { markPhoneVerified, removeUserPhone } from "@/lib/phone";
import { requireTotpWindow } from "@/lib/totp";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const role = await currentRole();
  if (role !== "SUPER_ADMIN") {
    return Response.json({ error: "Super Admin only" }, { status: 403 });
  }
  const admin = await currentUser();
  if (!admin?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  let body: { verified?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (body.verified !== true) {
    return Response.json({ error: "verified must be true" }, { status: 400 });
  }
  try {
    await markPhoneVerified(admin.id, id);
    return Response.json({ ok: true });
  } catch (e) {
    if ((e as Error).message === "no_phone") {
      return Response.json(
        { error: "user has no phone number" },
        { status: 404 },
      );
    }
    throw e;
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const role = await currentRole();
  if (role !== "SUPER_ADMIN") {
    return Response.json({ error: "Super Admin only" }, { status: 403 });
  }
  const admin = await currentUser();
  if (!admin?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const totp = await requireTotpWindow(admin.id);
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  const { id } = await params;
  try {
    await removeUserPhone(admin.id, id);
    return Response.json({ ok: true });
  } catch (e) {
    if ((e as Error).message === "no_phone") {
      return Response.json(
        { error: "user has no phone number" },
        { status: 404 },
      );
    }
    throw e;
  }
}
