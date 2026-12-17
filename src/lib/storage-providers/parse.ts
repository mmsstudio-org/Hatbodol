// HatBadal — storage provider type, parsing and serialising.

import {
  decryptSecret,
  encryptSecret,
  isEncrypted,
} from "../encryption";
import { maskSecret } from "../site-settings";
import {
  STORAGE_PROVIDER_TYPES,
  type StorageProviderType,
} from "../storage-provider-types";

export { STORAGE_PROVIDER_TYPES, type StorageProviderType };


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

export const MAX_PROVIDERS = 10;
/** Parse/serialise cap: live entries plus trashed ones, so trash
 *  entries are never silently dropped when 10 live providers exist. */
const MAX_STORED_PROVIDERS = MAX_PROVIDERS * 2;
export const SETTING_KEY = "storage_providers";

export function isType(v: unknown): v is StorageProviderType {
  return (
    v === "r2" || v === "neon" || v === "s3" || v === "s3-compatible"
  );
}

export function str(v: unknown): string {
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

