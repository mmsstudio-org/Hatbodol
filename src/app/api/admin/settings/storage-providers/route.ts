// HatBodol — storage providers list (fix batch 5).
// GET /api/admin/settings/storage-providers
//   site_settings.technical permission. The live provider list
//   (secrets decrypted, like other secret settings, so the eye
//   button can reveal them; a set secret never comes back blank),
//   each with DB-tracked usage, plus the trash section. Loading
//   this also purges trash entries older than 30 days.
// PUT /api/admin/settings/storage-providers { providers: [...] }
//   Saves the live list. Sensitive action: 15-minute TOTP window
//   (403 needTwoFactor; client shows the modal and retries).
//   Exactly one provider ends up active. Removing an entry here
//   is refused — deletion goes through the trash flow
//   (POST .../storage-providers/delete, Super Admin only), so a
//   bucket can never vanish from config by accident. Audit-logged.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { getDbUsageByProvider } from "@/lib/storage";
import {
  TRASH_DAYS,
  getAllStorageProviders,
  purgeExpiredTrashProviders,
  saveStorageProviders,
  validateStorageProviders,
  type StorageProvider,
} from "@/lib/storage-providers";

function shape(
  p: StorageProvider,
  usage: Record<string, { fileCount: number; totalBytes: number }>,
) {
  const u = usage[p.id] ?? { fileCount: 0, totalBytes: 0 };
  return {
    ...p,
    fileCount: u.fileCount,
    usedBytes: u.totalBytes,
  };
}

export async function GET() {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;

  const purged = await purgeExpiredTrashProviders(
    gate.session.user.id,
  ).catch(() => []);
  for (const p of purged) {
    await db.auditLog
      .create({
        data: {
          actorId: gate.session.user.id,
          action: "storage.provider_purge",
          entityType: "StorageProvider",
          entityId: p.id,
          details: { label: p.label, bucket: p.bucket, auto: true },
        },
      })
      .catch(() => undefined);
  }

  const [all, usage] = await Promise.all([
    getAllStorageProviders(),
    getDbUsageByProvider(),
  ]);
  const now = Date.now();
  return Response.json({
    providers: all
      .filter((p) => !p.deletedAt)
      .map((p) => shape(p, usage)),
    trash: all
      .filter((p) => p.deletedAt)
      .map((p) => ({
        ...shape(p, usage),
        daysLeft: Math.max(
          0,
          TRASH_DAYS -
            Math.floor(
              (now - new Date(p.deletedAt as string).getTime()) /
                (24 * 60 * 60 * 1000),
            ),
        ),
      })),
    trashDays: TRASH_DAYS,
    isSuperAdmin: gate.session.isSuperAdmin,
  });
}

export async function PUT(request: Request) {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  let body: { providers?: unknown };
  try {
    body = (await request.json()) as { providers?: unknown };
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const all = await getAllStorageProviders();
  const live = all.filter((p) => !p.deletedAt);
  const trash = all.filter((p) => p.deletedAt);
  const result = validateStorageProviders(body.providers, live);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  // No implicit deletion: an existing live entry missing from the
  // saved list must go through the trash flow instead.
  const incomingIds = new Set(result.providers.map((p) => p.id));
  const removed = live.filter((p) => !incomingIds.has(p.id));
  if (removed.length > 0) {
    return Response.json(
      {
        error: `Use the delete button to remove "${removed[0].label}" — providers are deleted through trash, not by saving.`,
      },
      { status: 400 },
    );
  }
  await saveStorageProviders(
    [...result.providers, ...trash],
    gate.session.user.id,
  );
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "settings.storage_providers",
      entityType: "SiteSetting",
      entityId: "TECHNICAL:storage_providers",
      details: {
        count: result.providers.length,
        activeId:
          result.providers.find((p) => p.active)?.id ?? null,
      },
    },
  });
  return Response.json({ ok: true });
}
