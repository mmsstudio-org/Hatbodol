// HatBadal — permanently delete a trashed storage provider.
// POST /api/admin/settings/storage-providers/purge { id }
// Super Admin ONLY + 15-minute TOTP window. Only a provider
// already in trash can be purged; its credentials are removed
// for good, so files in that bucket can no longer be deleted
// from the panel. Audit-logged with the recorded file count.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { purgeStorageProvider } from "@/lib/storage-providers";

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
  const result = await purgeStorageProvider(id, gate.session.user.id);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "storage.provider_purge",
      entityType: "StorageProvider",
      entityId: id,
      details: {
        label: result.provider.label,
        bucket: result.provider.bucket,
        fileCount,
        auto: false,
      },
    },
  });
  return Response.json({ ok: true, fileCount });
}
