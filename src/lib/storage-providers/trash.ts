// HatBodol — storage provider trash, restore and purge.

import type { StorageProvider } from "./parse";
import { getAllStorageProviders, saveStorageProviders } from "./store";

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
// height, whichever is bigger, neither may exceed it). Images are
// never cropped and no ratio is forced; the original ratio is
// always kept. Max size is in kilobytes; quality steps down until
// the WebP fits. Defaults: 1000 px, 200 KB.
// ---------------------------------------------------------------------------
