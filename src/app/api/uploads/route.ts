// HatBodol — image upload (post flow, blog cover, blog inline).
// POST /api/uploads (multipart FormData: field "file", optional
// field "kind" = listing | blog-cover | blog-inline, signed in).
// The frontend shrinks the image to the configured size/ratio as
// WebP first (src/lib/media.ts). The backend cross-checks against
// the same Site Settings limits and re-optimises anything bigger,
// off-ratio or not WebP (src/lib/image-optimise.ts), so what lands
// in storage is always the configured size/ratio in WebP.
// The file goes to the ACTIVE storage provider under
// listings/uploads/<userId>/<uuid>.webp and is registered in
// StoredFile with its provider + size. When no storage is
// configured the route returns a clear 503 and the post flow falls
// back to the Google Drive link path, which always works.

import { auth } from "@/auth";
import {
  ImageProcessingUnavailable,
  optimiseImageBuffer,
} from "@/lib/image-optimise";
import { isStorageConfigured, uploadObject } from "@/lib/storage";
import { getUploadLimits } from "@/lib/storage-providers";

// Raw uploads may exceed the stored-size limit (the backend
// re-optimises), but not without bound.
const MAX_RAW_BYTES = 20 * 1024 * 1024;
const KINDS = new Set([
  "listing",
  "blog-cover",
  "blog-inline",
  "hall-of-fame",
  "upload",
]);

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await isStorageConfigured())) {
    return Response.json(
      {
        error:
          "Image storage is not configured yet. Please use a Google Drive link instead.",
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
  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "No file uploaded" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return Response.json({ error: "Only images are allowed" }, { status: 400 });
  }
  if (file.size > MAX_RAW_BYTES) {
    return Response.json({ error: "Image is too large" }, { status: 400 });
  }
  const kindRaw = form.get("kind");
  const kind =
    typeof kindRaw === "string" && KINDS.has(kindRaw) ? kindRaw : "upload";

  const limits = await getUploadLimits();
  const raw = Buffer.from(await file.arrayBuffer());
  let optimised;
  try {
    // Hall of Fame photos keep their original ratio (no forced
    // centre-crop); dimension, WebP and the KB cap still apply.
    optimised = await optimiseImageBuffer(raw, limits, {
      keepRatio: kind === "hall-of-fame",
    });
  } catch (e) {
    if (e instanceof ImageProcessingUnavailable) {
      return Response.json({ error: e.message }, { status: 500 });
    }
    return Response.json(
      { error: "This image could not be processed" },
      { status: 400 },
    );
  }
  if (optimised.sizeBytes > limits.maxSizeKb * 1024) {
    return Response.json(
      {
        error: `Image is too large even after optimisation (max ${limits.maxSizeKb} KB)`,
      },
      { status: 400 },
    );
  }

  const key =
    kind === "hall-of-fame"
      ? `hall-of-fame/uploads/${session.user.id}/${crypto.randomUUID()}.webp`
      : `listings/uploads/${session.user.id}/${crypto.randomUUID()}.webp`;
  try {
    const uploaded = await uploadObject({
      key,
      body: optimised.buffer,
      contentType: optimised.contentType,
      kind,
    });
    return Response.json(
      {
        ok: true,
        url: uploaded.url,
        storageKey: key,
        providerId: uploaded.providerId,
        sizeBytes: uploaded.sizeBytes,
        width: optimised.width,
        height: optimised.height,
      },
      { status: 201 },
    );
  } catch {
    return Response.json({ error: "Upload failed" }, { status: 500 });
  }
}
