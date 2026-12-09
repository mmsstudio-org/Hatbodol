// HatBodol — admin areas API (one node).
// PATCH /api/admin/areas/[id] { isEnabled?, nameBn?, nameEn? }
// DELETE /api/admin/areas/[id]?force=true
// Admin / Super Admin only. Toggling a parent OFF hides its whole
// subtree in every public picker (the effective-availability rule),
// but the children rows stay in the database and can be re-enabled.
// DELETE is Super Admin ONLY (Batch 2 Step 3) and needs the 2FA
// window: a non-Super Admin gets 403 (attempt audit-logged), and
// without a fresh TOTP check the API answers 403 needTwoFactor.
// All logic lives in src/lib/location-admin.ts, shared with MCP.

import { auth, currentRole } from "@/auth";
import db from "@/lib/db";
import { deleteLocation, updateLocation } from "@/lib/location-admin";
import { requireTotpWindow } from "@/lib/totp";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const role = await currentRole();
  if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const session = await auth();
  const { id } = await params;
  let body: { isEnabled?: unknown; nameBn?: unknown; nameEn?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  try {
    const updated = await updateLocation(
      id,
      {
        isEnabled: typeof body.isEnabled === "boolean" ? body.isEnabled : undefined,
        nameBn: typeof body.nameBn === "string" ? body.nameBn : undefined,
        nameEn: typeof body.nameEn === "string" ? body.nameEn : undefined,
      },
      { type: "user", userId: session?.user?.id ?? null },
    );
    return Response.json({ ok: true, ...updated });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Update failed";
    const status = message === "Not found" ? 404 : 400;
    return Response.json({ error: message }, { status });
  }
}

// DELETE /api/admin/areas/[id]?force=true
// Deletes a node. When it has children, the delete is refused with
// their count unless force=true deletes the whole subtree.
// Super Admin ONLY, and only inside the 15-minute TOTP window.
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const role = await currentRole();
  if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const session = await auth();
  const { id } = await params;
  if (role !== "SUPER_ADMIN") {
    await db.auditLog
      .create({
        data: {
          actorId: session?.user?.id ?? null,
          action: "area.delete.denied",
          entityType: "AddressNode",
          entityId: id,
          details: { role },
        },
      })
      .catch(() => undefined);
    return Response.json(
      { error: "Super Admin only" },
      { status: 403 },
    );
  }
  const totp = await requireTotpWindow(session?.user?.id ?? "");
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  const { searchParams } = new URL(request.url);
  const force = searchParams.get("force") === "true";
  try {
    const result = await deleteLocation(
      id,
      force,
      { type: "user", userId: session?.user?.id ?? null },
    );
    return Response.json({ ok: true, ...result });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Delete failed";
    if (message === "Has children") {
      const childrenCount = (e as Error & { childrenCount?: number }).childrenCount ?? 0;
      return Response.json({ error: message, childrenCount }, { status: 409 });
    }
    const status = message === "Not found" ? 404 : 400;
    return Response.json({ error: message }, { status });
  }
}
