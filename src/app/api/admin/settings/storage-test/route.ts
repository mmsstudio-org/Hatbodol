// HatBodol — storage connection test, per provider (fix batch 5).
// POST /api/admin/settings/storage-test
//   {}                 -> test the ACTIVE provider
//   { providerId }     -> test that saved entry
//   { draft: {...} }   -> test unsaved values from the editor
// site_settings.technical permission. Writes a tiny test object
// and deletes it again; returns { ok, message } honestly.

import { adminSession } from "@/lib/admin-guard";
import {
  getStorageProviderById,
  testStorageConnection,
} from "@/lib/storage";
import {
  validateStorageProviders,
  type StorageProvider,
} from "@/lib/storage-providers";

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  let body: { providerId?: unknown; draft?: unknown } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }

  let target: StorageProvider | null = null;
  if (typeof body.providerId === "string" && body.providerId) {
    target = await getStorageProviderById(body.providerId);
    if (!target) {
      return Response.json(
        { ok: false, message: "Provider not found (save it first)." },
        { status: 404 },
      );
    }
  } else if (body.draft && typeof body.draft === "object") {
    // Validate the draft like a saved entry; secrets sent empty or
    // masked keep the stored value for the same id, so testing an
    // edited-but-unsaved entry still uses its real keys.
    const draft = body.draft as Record<string, unknown>;
    const existing =
      typeof draft.id === "string"
        ? await getStorageProviderById(draft.id)
        : null;
    const result = validateStorageProviders(
      [draft],
      existing ? [existing] : [],
    );
    if (!result.ok) {
      return Response.json({ ok: false, message: result.error });
    }
    target = result.providers[0];
  }

  const result = await testStorageConnection(target);
  return Response.json(result);
}
