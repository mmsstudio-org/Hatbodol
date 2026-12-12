// HatBodol — multiple storage providers (fix batch 5).
// Storage config is a dynamic admin-edited list in Site Settings >
// Storage, stored as one TECHNICAL setting (storage_providers, a
// JSON string), like the donation payment methods. Each entry is
// one S3-compatible bucket: Cloudflare R2, Neon Storage, AWS S3 or
// any generic S3-compatible store — all speak the same S3 API, so
// only endpoint / region / bucket / keys differ.
//
// Exactly ONE entry is active for new uploads. Switching the active
// entry affects only new uploads; files already stored remember
// their provider id (ListingImage.storageProviderId, StoredFile),
// so deletes and usage always hit the right bucket.
//
// Deleting a provider is a soft delete (fix batch 5 addition):
// the entry is marked deletedAt and sits in a trash section for
// 30 days (Super Admin only, 2FA-gated, warning modal in the UI).
// A trashed provider receives no uploads and its files cannot be
// deleted through it until it is restored; after 30 days it is
// purged permanently when storage settings are loaded. The active
// provider cannot be deleted at all — activate another one first.
//
// Access keys inside the JSON are encrypted at rest with
// ENCRYPTION_KEY (same helpers as secret settings). They are
// decrypted server-side only; the settings API returns them
// decrypted to a caller with the technical permission, exactly
// like other secret settings, so the eye button can reveal them.
//
// Legacy: the old single storage_* keys migrate into the list ONCE
// (first entry, active), then are cleared so they never come back.

import {
  decryptSecret,
  encryptSecret,
  isEncrypted,
} from "./encryption";
import {
  getSecretSetting,
  getSetting,
  maskSecret,
  setSettingValue,
} from "./site-settings";

export type StorageProviderType = "r2" | "neon" | "s3" | "s3-compatible";

export const STORAGE_PROVIDER_TYPES: {
  value: StorageProviderType;
  labelBn: string;
  labelEn: string;
}[] = [
  { value: "r2", labelBn: "Cloudflare R2", labelEn: "Cloudflare R2" },
  { value: "neon", labelBn: "Neon Storage", labelEn: "Neon Storage" },
  { value: "s3", labelBn: "AWS S3", labelEn: "AWS S3" },
  {
    value: "s3-compatible",
    labelBn: "অন্য S3-সামঞ্জস্যপূর্ণ",
    labelEn: "Other S3-compatible",
  },
];

export interface StorageProvider {
  id: string;
  label: string;
  type: StorageProviderType;
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl: string;
  /** Bucket capacity for the usage bar; 0 = not set / unknown. */
  capacityGb: number;
  /** Exactly one entry is active: new uploads go there. */
  active: boolean;
  /** Soft-delete timestamp (ISO) while in trash, else null. */
  deletedAt: string | null;
}

const MAX_PROVIDERS = 10;
/** Parse/serialise cap: live entries plus trashed ones, so trash
 *  entries are never silently dropped when 10 live providers exist. */
const MAX_STORED_PROVIDERS = MAX_PROVIDERS * 2;
const SETTING_KEY = "storage_providers";

function isType(v: unknown): v is StorageProviderType {
  return (
    v === "r2" || v === "neon" || v === "s3" || v === "s3-compatible"
  );
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

/** Decrypt one stored secret field. A value that cannot be
 *  decrypted (wrong ENCRYPTION_KEY) comes back masked, never
 *  blank, so a set secret never looks unset. */
function decryptField(raw: string): string {
  if (!raw) return "";
  if (!isEncrypted(raw)) return raw;
  try {
    return decryptSecret(raw);
  } catch {
    return maskSecret(raw);
  }
}

/** Parse the stored JSON into a clean provider list with decrypted
 *  secrets. Malformed input returns []. Exactly one entry ends up
 *  active: the first flagged active wins, and when none is flagged
 *  the first entry becomes active. */
export function parseStorageProviders(raw: unknown): StorageProvider[] {
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    if (!raw.trim()) return [];
    try {
      parsed = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  const out: StorageProvider[] = [];
  const seenIds = new Set<string>();
  for (const item of parsed.slice(0, MAX_STORED_PROVIDERS)) {
    if (!item || typeof item !== "object") continue;
    const m = item as Record<string, unknown>;
    const id = str(m.id);
    const label = str(m.label);
    if (!id || !label || seenIds.has(id)) continue;
    seenIds.add(id);
    const capacity = Number(m.capacityGb);
    out.push({
      id,
      label,
      type: isType(m.type) ? m.type : "s3-compatible",
      endpoint: str(m.endpoint),
      region: str(m.region) || "auto",
      bucket: str(m.bucket),
      accessKeyId: decryptField(str(m.accessKeyId)),
      secretAccessKey: decryptField(str(m.secretAccessKey)),
      publicBaseUrl: str(m.publicBaseUrl),
      capacityGb:
        Number.isFinite(capacity) && capacity > 0 ? capacity : 0,
      active: m.active === true,
      deletedAt:
        typeof m.deletedAt === "string" && m.deletedAt ? m.deletedAt : null,
    });
  }
  return enforceOneActive(out);
}

/** Exactly one active entry among the non-trashed entries (when
 *  any exist). Trashed entries are never active. */
export function enforceOneActive(
  list: StorageProvider[],
): StorageProvider[] {
  const live = list.filter((p) => !p.deletedAt);
  if (live.length === 0) {
    return list.map((p) => ({ ...p, active: false }));
  }
  const firstActive = live.findIndex((p) => p.active);
  const activeId = live[firstActive === -1 ? 0 : firstActive].id;
  return list.map((p) => ({
    ...p,
    active: !p.deletedAt && p.id === activeId,
  }));
}

/** Serialise for storage: secret fields are encrypted (values that
 *  are already encrypted, or empty, pass through unchanged). */
export function serializeStorageProviders(
  list: StorageProvider[],
): string {
  const enc = (v: string) =>
    v && !isEncrypted(v) ? encryptSecret(v) : v;
  return JSON.stringify(
    enforceOneActive(list)
      .slice(0, MAX_STORED_PROVIDERS)
      .map((p) => ({
        id: p.id,
        label: p.label.trim(),
        type: p.type,
        endpoint: p.endpoint.trim(),
        region: p.region.trim() || "auto",
        bucket: p.bucket.trim(),
        accessKeyId: enc(p.accessKeyId.trim()),
        secretAccessKey: enc(p.secretAccessKey.trim()),
        publicBaseUrl: p.publicBaseUrl.trim(),
        capacityGb: p.capacityGb > 0 ? p.capacityGb : 0,
        active: p.active,
        deletedAt: p.deletedAt,
      })),
  );
}

/** A provider can take uploads when it has a bucket and keys, and
 *  an endpoint (AWS S3 may leave the endpoint empty: the SDK then
 *  uses the regional AWS endpoint). */
export function isProviderConfigured(p: StorageProvider): boolean {
  if (!p.bucket || !p.accessKeyId || !p.secretAccessKey) return false;
  if (p.type !== "s3" && !p.endpoint) return false;
  return true;
}

const LEGACY_KEYS = [
  "storage_provider",
  "storage_endpoint",
  "storage_region",
  "storage_bucket",
  "storage_access_key_id",
  "storage_secret_access_key",
  "storage_public_base_url",
] as const;

function legacyLabel(type: string, bucket: string): string {
  const name =
    type === "neon"
      ? "Neon Storage"
      : type === "s3"
        ? "AWS S3"
        : type === "r2"
          ? "Cloudflare R2"
          : "Storage";
  return bucket ? `${name} (${bucket})` : name;
}

/** Every entry including trash (with the one-time legacy
 *  migration). Settings APIs use this; upload/delete paths use
 *  getStorageProviders(), which excludes trash. */
export async function getAllStorageProviders(): Promise<StorageProvider[]> {
  const raw = await getSetting<string>("TECHNICAL", SETTING_KEY, "");
  const stored = parseStorageProviders(raw);
  if (stored.length > 0) return stored;

  const [type, endpoint, region, bucket, publicBaseUrl] =
    await Promise.all([
      getSetting<string>("TECHNICAL", "storage_provider", ""),
      getSetting<string>("TECHNICAL", "storage_endpoint", ""),
      getSetting<string>("TECHNICAL", "storage_region", ""),
      getSetting<string>("TECHNICAL", "storage_bucket", ""),
      getSetting<string>("TECHNICAL", "storage_public_base_url", ""),
    ]);
  const [accessKeyId, secretAccessKey] = await Promise.all([
    getSecretSetting("TECHNICAL", "storage_access_key_id").catch(
      () => "",
    ),
    getSecretSetting("TECHNICAL", "storage_secret_access_key").catch(
      () => "",
    ),
  ]);
  const configured = Boolean(
    endpoint.trim() || accessKeyId || secretAccessKey,
  );
  if (!configured) return [];

  const migrated: StorageProvider[] = [
    {
      id: "primary",
      label: legacyLabel(type, bucket.trim()),
      type: isType(type) ? type : "s3-compatible",
      endpoint: endpoint.trim(),
      region: region.trim() || "auto",
      bucket: bucket.trim(),
      accessKeyId,
      secretAccessKey,
      publicBaseUrl: publicBaseUrl.trim(),
      capacityGb: 0,
      active: true,
      deletedAt: null,
    },
  ];
  await setSettingValue(
    "TECHNICAL",
    SETTING_KEY,
    serializeStorageProviders(migrated),
    null,
    false,
  ).catch(() => undefined);
  // Clear the legacy keys so the migration never runs again and a
  // later "remove all providers" cannot resurrect them.
  await Promise.all(
    LEGACY_KEYS.map((k) =>
      setSettingValue("TECHNICAL", k, "", null, false),
    ),
  ).catch(() => undefined);
  return migrated;
}

/** The live provider list (trash excluded): the stored list when
 *  it has entries, otherwise the one-time legacy migration,
 *  otherwise []. */
export async function getStorageProviders(): Promise<StorageProvider[]> {
  const all = await getAllStorageProviders();
  return all.filter((p) => !p.deletedAt);
}

/** The provider new uploads go to, or null when none is set up. */
export async function getActiveStorageProvider(): Promise<StorageProvider | null> {
  const list = await getStorageProviders();
  return list.find((p) => p.active) ?? list[0] ?? null;
}

export async function getStorageProviderById(
  id: string | null | undefined,
): Promise<StorageProvider | null> {
  if (!id) return null;
  const list = await getStorageProviders();
  return list.find((p) => p.id === id) ?? null;
}

export type ValidateResult =
  | { ok: true; providers: StorageProvider[] }
  | { ok: false; error: string };

/** Validate a provider list coming from the settings UI. Secret
 *  fields that arrive empty or masked keep the stored value for
 *  the same entry id, so saving can never wipe a set secret by
 *  accident (remove the entry to remove its keys). */
export function validateStorageProviders(
  input: unknown,
  existing: StorageProvider[],
): ValidateResult {
  if (!Array.isArray(input)) {
    return { ok: false, error: "providers must be a list" };
  }
  if (input.length > MAX_PROVIDERS) {
    return {
      ok: false,
      error: `at most ${MAX_PROVIDERS} storage providers`,
    };
  }
  const byId = new Map(existing.map((p) => [p.id, p]));
  const out: StorageProvider[] = [];
  const seenIds = new Set<string>();
  for (const item of input) {
    if (!item || typeof item !== "object") {
      return { ok: false, error: "each provider must be an object" };
    }
    const m = item as Record<string, unknown>;
    let id = str(m.id);
    if (!id) id = crypto.randomUUID();
    if (seenIds.has(id)) {
      return { ok: false, error: "duplicate provider id" };
    }
    seenIds.add(id);
    const label = str(m.label);
    if (!label) return { ok: false, error: "each provider needs a label" };
    if (label.length > 80) return { ok: false, error: "label is too long" };
    const endpoint = str(m.endpoint);
    const bucket = str(m.bucket);
    const publicBaseUrl = str(m.publicBaseUrl);
    if (endpoint.length > 300 || publicBaseUrl.length > 300) {
      return { ok: false, error: "endpoint / public URL is too long" };
    }
    if (bucket.length > 63) {
      return { ok: false, error: "bucket name is too long" };
    }
    for (const url of [endpoint, publicBaseUrl]) {
      if (url && !/^https?:\/\//.test(url)) {
        return {
          ok: false,
          error: "endpoint and public base URL must start with http(s)://",
        };
      }
    }
    const keepSecret = (v: unknown, prev: string | undefined) => {
      const s = str(v);
      if (!s || s.includes("•")) return prev ?? "";
      return s;
    };
    const prev = byId.get(id);
    const capacity = Number(m.capacityGb);
    out.push({
      id,
      label,
      type: isType(m.type) ? m.type : "s3-compatible",
      endpoint,
      region: str(m.region).slice(0, 40) || "auto",
      bucket,
      accessKeyId: keepSecret(m.accessKeyId, prev?.accessKeyId),
      secretAccessKey: keepSecret(
        m.secretAccessKey,
        prev?.secretAccessKey,
      ),
      publicBaseUrl,
      capacityGb:
        Number.isFinite(capacity) && capacity > 0
          ? Math.min(capacity, 100000)
          : 0,
      active: m.active === true,
      deletedAt: null,
    });
  }
  return { ok: true, providers: enforceOneActive(out) };
}

export async function saveStorageProviders(
  list: StorageProvider[],
  updatedById: string | null,
): Promise<void> {
  await setSettingValue(
    "TECHNICAL",
    SETTING_KEY,
    serializeStorageProviders(list),
    updatedById,
    false,
  );
}

// ---------------------------------------------------------------------------
// Soft-delete trash (fix batch 5 addition). Deleting a provider
// marks deletedAt; it leaves the live list, receives no uploads,
// and its files cannot be deleted through it until restored.
// After TRASH_DAYS it is purged permanently. The active provider
// can never be deleted — another provider must be activated first.
// The API routes enforce Super Admin + 2FA window + audit log;
// these helpers hold the state rules.
// ---------------------------------------------------------------------------

export const TRASH_DAYS = 30;

export type ProviderActionResult =
  | { ok: true; provider: StorageProvider }
  | { ok: false; error: string; status: number };

export async function trashStorageProvider(
  id: string,
  updatedById: string | null,
): Promise<ProviderActionResult> {
  const all = await getAllStorageProviders();
  const target = all.find((p) => p.id === id);
  if (!target) return { ok: false, error: "provider not found", status: 404 };
  if (target.deletedAt) {
    return { ok: false, error: "provider is already in trash", status: 400 };
  }
  if (target.active) {
    return {
      ok: false,
      error:
        "The active provider cannot be deleted. Activate another provider first, then delete this one.",
      status: 400,
    };
  }
  const updated = all.map((p) =>
    p.id === id
      ? { ...p, active: false, deletedAt: new Date().toISOString() }
      : p,
  );
  await saveStorageProviders(updated, updatedById);
  return { ok: true, provider: updated.find((p) => p.id === id)! };
}

export async function restoreStorageProvider(
  id: string,
  updatedById: string | null,
): Promise<ProviderActionResult> {
  const all = await getAllStorageProviders();
  const target = all.find((p) => p.id === id);
  if (!target) return { ok: false, error: "provider not found", status: 404 };
  if (!target.deletedAt) {
    return { ok: false, error: "provider is not in trash", status: 400 };
  }
  const updated = all.map((p) =>
    p.id === id ? { ...p, deletedAt: null, active: false } : p,
  );
  await saveStorageProviders(updated, updatedById);
  return { ok: true, provider: updated.find((p) => p.id === id)! };
}

export async function purgeStorageProvider(
  id: string,
  updatedById: string | null,
): Promise<ProviderActionResult> {
  const all = await getAllStorageProviders();
  const target = all.find((p) => p.id === id);
  if (!target) return { ok: false, error: "provider not found", status: 404 };
  if (!target.deletedAt) {
    return {
      ok: false,
      error: "only a trashed provider can be permanently deleted",
      status: 400,
    };
  }
  await saveStorageProviders(
    all.filter((p) => p.id !== id),
    updatedById,
  );
  return { ok: true, provider: target };
}

/** Permanently remove trash entries older than TRASH_DAYS. Called
 *  when storage settings are loaded. Returns the purged entries
 *  (for the audit log); empty when nothing expired. */
export async function purgeExpiredTrashProviders(
  updatedById: string | null,
): Promise<StorageProvider[]> {
  const all = await getAllStorageProviders();
  const cutoff = Date.now() - TRASH_DAYS * 24 * 60 * 60 * 1000;
  const expired = all.filter(
    (p) => p.deletedAt && new Date(p.deletedAt).getTime() < cutoff,
  );
  if (expired.length === 0) return [];
  const expiredIds = new Set(expired.map((p) => p.id));
  await saveStorageProviders(
    all.filter((p) => !expiredIds.has(p.id)),
    updatedById,
  );
  return expired;
}

// ---------------------------------------------------------------------------
// Upload limits (Site Settings > Storage). The frontend shrinks to
// these before upload; the backend cross-checks and re-optimises to
// the same numbers, so both sides read one source of truth.
//
// One max dimension in pixels caps the LONGER side (width or
// height, whichever is bigger — neither may exceed it), combined
// with the aspect-ratio centre crop: ratio 4:3 + dimension 1000
// gives at most 1000x750. Max size is in kilobytes; quality steps
// down until the WebP fits. Legacy upload_max_width /
// upload_max_height / upload_max_bytes migrate once into
// upload_max_dimension / upload_max_size_kb and are then cleared.
// Values still at the old seeded defaults (1600 / 1600 / 2097152)
// count as never customised, so they land on the new defaults
// (1000 px, 200 KB) instead of carrying the old numbers over.
// ---------------------------------------------------------------------------

export interface UploadLimits {
  /** Longer side (width or height) may not exceed this, in px. */
  maxDimension: number;
  /** Stored file size cap, in kilobytes. */
  maxSizeKb: number;
  maxPhotos: number;
  /** Width / height, e.g. 4/3. */
  ratio: number;
  ratioLabel: string;
  /** WebP quality 1-100. */
  quality: number;
}

export const DEFAULT_UPLOAD_LIMITS: UploadLimits = {
  maxDimension: 1000,
  maxSizeKb: 200,
  maxPhotos: 4,
  ratio: 4 / 3,
  ratioLabel: "4:3",
  quality: 82,
};

/** Allowed ranges for the two numeric limits (settings UI + API). */
export const UPLOAD_DIMENSION_RANGE = { min: 200, max: 4000 } as const;
export const UPLOAD_SIZE_KB_RANGE = { min: 20, max: 5000 } as const;

const LEGACY_UPLOAD_KEYS = [
  "upload_max_width",
  "upload_max_height",
  "upload_max_bytes",
] as const;
// Old seeded defaults: still holding these means never customised.
const LEGACY_DEFAULT_DIMENSION = 1600;
const LEGACY_DEFAULT_BYTES = 2097152;

/** Parse "4:3" / "16/9" / "1.5" into a ratio number, or null. */
export function parseRatio(raw: unknown): number | null {
  if (typeof raw === "number" && raw > 0) return raw;
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  const pair = s.match(/^(\d+(?:\.\d+)?)\s*[:/]\s*(\d+(?:\.\d+)?)$/);
  if (pair) {
    const h = Number(pair[2]);
    return h > 0 ? Number(pair[1]) / h : null;
  }
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function positiveInt(v: unknown, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : fallback;
}

/** A stored numeric setting, or null when unset / cleared / invalid. */
function storedInt(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

function clamp(v: number, range: { min: number; max: number }): number {
  return Math.min(Math.max(v, range.min), range.max);
}

export async function getUploadLimits(): Promise<UploadLimits> {
  const [dim, sizeKb, legacyW, legacyH, legacyBytes, photos, ratioRaw, quality] =
    await Promise.all([
      getSetting<unknown>("TECHNICAL", "upload_max_dimension", null),
      getSetting<unknown>("TECHNICAL", "upload_max_size_kb", null),
      getSetting<unknown>("TECHNICAL", "upload_max_width", null),
      getSetting<unknown>("TECHNICAL", "upload_max_height", null),
      getSetting<unknown>("TECHNICAL", "upload_max_bytes", null),
      getSetting<unknown>("TECHNICAL", "upload_max_photos", 4),
      getSetting<unknown>("TECHNICAL", "upload_aspect_ratio", "4:3"),
      getSetting<unknown>("TECHNICAL", "upload_quality", 82),
    ]);

  // One-time legacy migration. Customised legacy values win (even
  // over a seed-created new key, so running db:seed first cannot
  // lose them); untouched old defaults fall through to the new
  // defaults. Legacy keys are cleared so this never runs again.
  const w = storedInt(legacyW);
  const h = storedInt(legacyH);
  const bytes = storedInt(legacyBytes);
  const legacyDimensionCustom =
    (w !== null || h !== null) &&
    !(
      (w ?? LEGACY_DEFAULT_DIMENSION) === LEGACY_DEFAULT_DIMENSION &&
      (h ?? LEGACY_DEFAULT_DIMENSION) === LEGACY_DEFAULT_DIMENSION
    );
  const legacySizeCustom = bytes !== null && bytes !== LEGACY_DEFAULT_BYTES;

  const maxDimension = clamp(
    legacyDimensionCustom
      ? Math.max(w ?? 0, h ?? 0)
      : (storedInt(dim) ?? DEFAULT_UPLOAD_LIMITS.maxDimension),
    UPLOAD_DIMENSION_RANGE,
  );
  const maxSizeKb = clamp(
    legacySizeCustom
      ? Math.round((bytes as number) / 1024)
      : (storedInt(sizeKb) ?? DEFAULT_UPLOAD_LIMITS.maxSizeKb),
    UPLOAD_SIZE_KB_RANGE,
  );

  const legacyPresent = w !== null || h !== null || bytes !== null;
  if (legacyPresent || storedInt(dim) === null || storedInt(sizeKb) === null) {
    // Persist the resolved values and clear the legacy keys. A
    // failed write (e.g. DB briefly unavailable) never breaks the
    // read; the next call simply retries the migration.
    await Promise.all([
      setSettingValue(
        "TECHNICAL",
        "upload_max_dimension",
        maxDimension,
        null,
        false,
      ),
      setSettingValue(
        "TECHNICAL",
        "upload_max_size_kb",
        maxSizeKb,
        null,
        false,
      ),
      ...LEGACY_UPLOAD_KEYS.map((k) =>
        setSettingValue("TECHNICAL", k, "", null, false),
      ),
    ]).catch(() => undefined);
  }

  const ratio = parseRatio(ratioRaw) ?? DEFAULT_UPLOAD_LIMITS.ratio;
  const q = Number(quality);
  return {
    maxDimension,
    maxSizeKb,
    maxPhotos: Math.min(positiveInt(photos, 4), 20),
    ratio,
    ratioLabel:
      typeof ratioRaw === "string" && ratioRaw.trim()
        ? ratioRaw.trim()
        : "4:3",
    quality:
      Number.isFinite(q) && q >= 1 && q <= 100
        ? Math.round(q)
        : DEFAULT_UPLOAD_LIMITS.quality,
  };
}
