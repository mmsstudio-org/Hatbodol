// HatBadal — storage provider loading, validation and saving.

import { getSetting, setSettingValue } from "../site-settings";
import {
  MAX_PROVIDERS,
  SETTING_KEY,
  enforceOneActive,
  isType,
  parseStorageProviders,
  serializeStorageProviders,
  str,
  type StorageProvider,
} from "./parse";

/** Every entry including trash. Settings APIs use this;
 *  upload/delete paths use getStorageProviders(), which excludes
 *  trash. */
export async function getAllStorageProviders(): Promise<StorageProvider[]> {
  const raw = await getSetting<string>("TECHNICAL", SETTING_KEY, "");
  return parseStorageProviders(raw);
}

/** The live provider list (trash excluded). */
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

