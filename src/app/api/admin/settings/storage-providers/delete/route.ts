// HatBodol — delete a storage provider to trash (fix batch 5).
// POST /api/admin/settings/storage-providers/delete { id }
// Super Admin ONLY + 15-minute TOTP window. Soft delete: the
// entry is marked deletedAt, leaves the live list, receives no
// uploads, and its files cannot be deleted through it until
// restored. After 30 days in trash it is purged permanently.
// The ACTIVE provider cannot be deleted — another provider must
// be activated first. Audit-logged; returns how many recorded
// files still reference the provider.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { trashStorageProvider } from "@/lib/storage-providers";

export async function POST(request: Request) {
  const gate = await adminSession({ superOnly: true });
  if (!gate.ok) return gate.response;
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  let body: { id?: unknown };
  try {
    body = (await request.json()) as { id?: unknown };
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id) return Response.json({ error: "id is required" }, { status: 400 });

  const fileCount = await db.storedFile
    .count({ where: { providerId: id } })
    .catch(() => 0);
  const result = await trashStorageProvider(id, gate.session.user.id);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "storage.provider_delete",
      entityType: "StorageProvider",
      entityId: id,
      details: {
        label: result.provider.label,
        bucket: result.provider.bucket,
        fileCount,
      },
    },
  });
  return Response.json({ ok: true, fileCount });
}
