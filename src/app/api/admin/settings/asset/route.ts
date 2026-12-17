// HatBadal — logo / favicon upload for Site Settings.
// POST /api/admin/settings/asset (multipart FormData: file + key)
//   key is logo_url or favicon_url (site_settings.basic permission
//   + 2FA window). The file goes to the ACTIVE storage provider
//   under site/<key>-<uuid>.<ext>, keeping its original format
//   (SVG/PNG logos are not forced through the WebP pipeline). The
//   provider id + size are recorded next to the URL (SYSTEM
//   settings <key>_provider_id / <key>_size_bytes, plus a
//   StoredFile row), and the old object is deleted from the
//   provider it actually lives on, even after the active provider
//   changed. Upload happens before the old file is removed, so a
//   failed upload never loses the current logo.

import { adminSession, sensitiveGate } from "@/lib/admin-guard";
import db from "@/lib/db";
import { getSetting, setSettingValue } from "@/lib/site-settings";
import { revalidateSettings } from "@/lib/revalidate-public";
import {
  deleteObjectByUrl,
  isStorageConfigured,
  markStoredFilesAttached,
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
  const ext =
    file.type === "image/png"
      ? "png"
      : file.type === "image/svg+xml"
        ? "svg"
        : file.type === "image/webp"
          ? "webp"
          : "jpg";
  const storageKey = `site/${key}-${crypto.randomUUID()}.${ext}`;
  const bytes = new Uint8Array(await file.arrayBuffer());

  const [oldUrl, oldProviderId] = await Promise.all([
    getSetting<string>("BASIC", key, ""),
    getSetting<string>("SYSTEM", `${key}_provider_id`, ""),
  ]);

  let uploaded;
  try {
    uploaded = await uploadObject({
      key: storageKey,
      body: Buffer.from(bytes),
      contentType: file.type,
      kind: key === "logo_url" ? "logo" : "favicon",
      uploadedById: gate.session.user.id,
    });
  } catch {
    return Response.json({ error: "Upload failed" }, { status: 500 });
  }

  await setSettingValue("BASIC", key, uploaded.url, gate.session.user.id, false);
  await setSettingValue(
    "SYSTEM",
    `${key}_provider_id`,
    uploaded.providerId,
    gate.session.user.id,
    false,
  );
  await setSettingValue(
    "SYSTEM",
    `${key}_size_bytes`,
    uploaded.sizeBytes,
    gate.session.user.id,
    false,
  );

  // Orphan tracking: the setting now points at this file.
  await markStoredFilesAttached({
    keys: [storageKey],
    urls: [uploaded.url],
    attachedType: "SiteSetting",
    attachedId: `BASIC:${key}`,
  });

  revalidateSettings();

  // Remove the old object from its own provider (local /logo.png
  // matches no provider, so nothing is deleted for it).
  if (oldUrl && oldUrl !== uploaded.url) {
    await deleteObjectByUrl(oldUrl, oldProviderId || null).catch(
      () => undefined,
    );
  }

  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "settings.asset",
      entityType: "SiteSetting",
      entityId: `BASIC:${key}`,
      details: { storageKey, providerId: uploaded.providerId },
    },
  });
  return Response.json(
    {
      ok: true,
      url: uploaded.url,
      storageKey,
      providerId: uploaded.providerId,
      sizeBytes: uploaded.sizeBytes,
    },
    { status: 201 },
  );
}
