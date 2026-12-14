// HatBodol — real bucket usage for one storage provider.
// POST /api/admin/settings/storage-usage { providerId }
// site_settings.technical permission. Lists the bucket with the
// provider's own credentials (ListObjectsV2, paginated, capped)
// and returns the real object count + total bytes. The usage bars
// in Site Settings normally show DB-tracked bytes (fast,
// approximate); this is the on-demand ground truth.

import { adminSession } from "@/lib/admin-guard";
import {
  getStorageProviderById,
  isProviderConfigured,
  listBucketUsage,
} from "@/lib/storage";

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  let body: { providerId?: unknown };
  try {
    body = (await request.json()) as { providerId?: unknown };
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const id = typeof body.providerId === "string" ? body.providerId : "";
  if (!id) return Response.json({ error: "providerId is required" }, { status: 400 });
  const provider = await getStorageProviderById(id);
  if (!provider) {
    return Response.json({ error: "provider not found" }, { status: 404 });
  }
  if (!isProviderConfigured(provider)) {
    return Response.json(
      { error: "This provider is not fully configured yet." },
      { status: 400 },
    );
  }
  try {
    const usage = await listBucketUsage(provider);
    return Response.json({ ok: true, ...usage });
  } catch (e) {
    return Response.json(
      {
        ok: false,
        error:
          e instanceof Error ? e.message : "Could not list the bucket",
      },
      { status: 502 },
    );
  }
}
