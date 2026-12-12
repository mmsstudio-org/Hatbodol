// HatBodol — storage connection test. Super Admin only.
// POST /api/admin/settings/storage-test — writes a tiny test object
// to the configured S3-compatible storage (Neon Object Storage or
// Cloudflare R2, whichever the Site Settings say) and deletes it
// again. Returns { ok, message } honestly: a wrong endpoint, bad
// keys or a missing bucket come back as ok: false with the
// provider's message.

import { adminSession } from "@/lib/admin-guard";
import { testStorageConnection } from "@/lib/storage";

export async function POST() {
  const gate = await adminSession({ permission: "site_settings.technical" });
  if (!gate.ok) return gate.response;
  const result = await testStorageConnection();
  return Response.json(result);
}
