// HatBodol — logo / favicon upload for Site Settings.
// POST /api/admin/settings/asset (multipart FormData: file + key)
//   Super Admin only. key is logo_url or favicon_url. The file goes
//   to S3-compatible storage under site/<key>-<uuid>.<ext>; the old
//   stored object is deleted first, then the setting is updated.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { setSettingValue } from "@/lib/site-settings";
import {
  deleteObject,
  isStorageConfigured,
  keyFromPublicUrl,
  uploadObject,
} from "@/lib/storage";

const ASSET_KEYS = ["logo_url", "favicon_url"] as const;

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "site_settings.basic" });
  if (!gate.ok) return gate.response;
  const sensitive = await sensitiveGate(gate.session.user.id);
  if (sensitive) return sensitive;
  if (!(await isStorageConfigured())) {
    return Response.json(
      {
        error:
          "Image storage is not configured yet. Set the storage settings first.",
      },
      { status: 503 },
    );
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Invalid upload" }, { status: 400 });
  }
  const key = form.get("key");
  if (typeof key !== "string" || !(ASSET_KEYS as readonly string[]).includes(key)) {
    return Response.json(
      { error: "key must be logo_url or favicon_url" },
      { status: 400 },
    );
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "No file uploaded" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return Response.json({ error: "Only images are allowed" }, { status: 400 });
  }
  if (file.size > 2 * 1024 * 1024) {
    return Response.json({ error: "Image is too large" }, { status: 400 });
  }
  const ext = file.type === "image/png" ? "png" : file.type === "image/svg+xml" ? "svg" : "jpg";
  const storageKey = `site/${key}-${crypto.randomUUID()}.${ext}`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  // Delete the old stored object first (local /logo.png has no
  // storage key, so keyFromPublicUrl returns null and nothing is
  // deleted for it).
  const all = await db.siteSetting.findUnique({
    where: { segment_key: { segment: "BASIC", key } },
  });
  const oldUrl =
    (all as { value: unknown } | null)?.value != null
      ? String((all as { value: unknown }).value)
      : "";
  const oldKey = oldUrl ? await keyFromPublicUrl(oldUrl) : null;
  if (oldKey) {
    await deleteObject(oldKey).catch(() => undefined);
  }
  let url: string;
  try {
    url = await uploadObject({
      key: storageKey,
      body: Buffer.from(bytes),
      contentType: file.type,
    });
  } catch {
    return Response.json({ error: "Upload failed" }, { status: 500 });
  }
  await setSettingValue("BASIC", key, url, gate.session.user.id, false);
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "settings.asset",
      entityType: "SiteSetting",
      entityId: `BASIC:${key}`,
      details: { storageKey },
    },
  });
  return Response.json({ ok: true, url, storageKey }, { status: 201 });
}
