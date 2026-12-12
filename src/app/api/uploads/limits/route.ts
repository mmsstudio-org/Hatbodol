// HatBodol — public upload limits.
// GET /api/uploads/limits — the Site Settings upload limits the
// frontend shrinks images to before upload (max size, ratio,
// WebP quality). Public on purpose: the numbers are not secret,
// and the post flow needs them before sign-in completes. The
// backend enforces the same limits again on upload.

import { getUploadLimits } from "@/lib/storage-providers";

export async function GET() {
  const limits = await getUploadLimits();
  return Response.json(limits, {
    headers: { "Cache-Control": "public, max-age=300" },
  });
}
