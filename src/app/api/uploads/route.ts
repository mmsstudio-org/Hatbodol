// HatBodol — image upload for the post flow.
// POST /api/uploads (multipart FormData, field "file", signed in).
// The frontend optimises the image first (see optimiseImageFile in
// src/lib/media.ts). The file goes to S3-compatible storage under
// listings/uploads/<userId>/<uuid>.jpg. When storage is not
// configured the route returns a clear 503 and the post flow falls
// back to the Google Drive link path, which always works.

import { auth } from "@/auth";
import { isStorageConfigured, uploadObject } from "@/lib/storage";

const MAX_BYTES = 2 * 1024 * 1024;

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
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "Image is too large" }, { status: 400 });
  }
  const key = `listings/uploads/${session.user.id}/${crypto.randomUUID()}.jpg`;
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    const url = await uploadObject({
      key,
      body: Buffer.from(bytes),
      contentType: file.type,
    });
    return Response.json({ ok: true, url, storageKey: key }, { status: 201 });
  } catch {
    return Response.json({ error: "Upload failed" }, { status: 500 });
  }
}
