// HatBodol — site settings API. Super Admin only, both routes.
// GET /api/admin/settings — every BASIC + TECHNICAL setting. Secret
//   values come back DECRYPTED (this route is Super Admin only), so
//   the UI shows dots for a set value and reveals it with the eye
//   button; an unset secret comes back "". If decryption fails
//   (wrong ENCRYPTION_KEY) a set secret falls back to its masked
//   form, so it never looks empty.
// PATCH /api/admin/settings { segment, key, value } — writes one
//   setting. Secrets are encrypted at rest; an empty secret value
//   means "leave the stored value unchanged". Audit-logged.

import { decryptSecret, isEncrypted } from "@/lib/encryption";
import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { settingLimit } from "@/lib/field-limits";
import {
  encryptSettingValue,
  getAllSettings,
  maskSecret,
  setSettingValue,
  type SettingSegment,
} from "@/lib/site-settings";
import { BASIC_KEYS, TECHNICAL_KEYS, isSecretKey, settingSegment } from "./keys";

export async function GET() {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const all = await getAllSettings();
  const shape = (keys: string[], segment: SettingSegment) =>
    keys.map((key) => {
      const row = all[`${segment}:${key}`];
      const secret = isSecretKey(key);
      // The value column is Prisma Json; in practice settings hold
      // a string, number or boolean.
      const raw = (row?.value ?? null) as
        | string
        | number
        | boolean
        | null;
      let value: string | number | boolean | null = raw;
      if (secret) {
        if (raw === null || raw === "") {
          value = "";
        } else {
          const s = String(raw);
          try {
            value = isEncrypted(s) ? decryptSecret(s) : s;
          } catch {
            value = maskSecret(s);
          }
        }
      }
      return { key, segment, isSecret: secret, value };
    });
  return Response.json({
    basic: shape(BASIC_KEYS, "BASIC"),
    technical: shape(TECHNICAL_KEYS, "TECHNICAL"),
  });
}

export async function PATCH(request: Request) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  let body: { segment?: unknown; key?: unknown; value?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const key = typeof body.key === "string" ? body.key.trim() : "";
  const segment =
    typeof body.segment === "string" ? body.segment.trim() : "";
  const expected = settingSegment(key);
  if (!expected || segment !== expected) {
    return Response.json({ error: "unknown setting key" }, { status: 400 });
  }
  const secret = isSecretKey(key);
  const value = body.value;
  // Server-side length check from the central limits map (the form
  // also enforces maxLength). Over-long values are rejected with a
  // clear error, never silently truncated.
  if (typeof value === "string") {
    const limit = settingLimit(key);
    if (limit !== null && value.length > limit) {
      return Response.json(
        { error: `${key} is too long (max ${limit} characters)` },
        { status: 400 },
      );
    }
  }
  if (secret) {
    // Empty secret input keeps the stored value (the client sends
    // the masked display value, which must never be stored).
    if (value === "" || value === null || value === undefined) {
      return Response.json({ ok: true, unchanged: true });
    }
    if (typeof value !== "string" || value.includes("•")) {
      return Response.json({ error: "invalid secret value" }, { status: 400 });
    }
    await setSettingValue(
      expected,
      key,
      encryptSettingValue(value),
      gate.session.user.id,
      true,
    );
  } else {
    if (
      typeof value !== "string" &&
      typeof value !== "number" &&
      typeof value !== "boolean"
    ) {
      return Response.json({ error: "invalid value" }, { status: 400 });
    }
    await setSettingValue(
      expected,
      key,
      value,
      gate.session.user.id,
      false,
    );
  }
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "settings.update",
      entityType: "SiteSetting",
      entityId: `${expected}:${key}`,
      details: { secret },
    },
  });
  return Response.json({ ok: true });
}
