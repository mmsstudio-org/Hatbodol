// HatBadal — restore a storage provider from trash (fix batch 5).
// POST /api/admin/settings/storage-providers/restore { id }
// Super Admin ONLY + 15-minute TOTP window. The entry returns to
// the live list (not active — activation is a separate choice)
// and its files become deletable through it again. Audit-logged.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { restoreStorageProvider } from "@/lib/storage-providers";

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

  const result = await restoreStorageProvider(id, gate.session.user.id);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "storage.provider_restore",
      entityType: "StorageProvider",
      entityId: id,
      details: {
        label: result.provider.label,
        bucket: result.provider.bucket,
      },
    },
  });
  return Response.json({ ok: true });
}
