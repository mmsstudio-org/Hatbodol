// HatBodol — S3-compatible storage, multiple providers (fix batch 5).
// The admin configures a LIST of storage entries in Site Settings >
// Storage (Cloudflare R2, Neon Storage, AWS S3, any S3-compatible
// store — see src/lib/storage-providers.ts). Exactly one entry is
// active for new uploads; when a bucket fills up the admin adds
// another entry and switches the active flag, and later uploads go
// to the new bucket.
//
// Every uploaded object remembers its provider: uploadObject
// registers a StoredFile row (providerId + sizeBytes), and callers
// also store providerId/sizeBytes on the owning row (ListingImage,
// BlogPost cover, logo/favicon settings). Deletes resolve the
// provider the file actually lives on — never just the active one —
// so removing an old image cleans the old bucket automatically.
//
// Uploaded files live under: listings/uploads/<userId>/<uuid>.webp,
// or site/<key>-<uuid>.<ext> for logo / favicon.

import {
  DeleteObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import db from "@/lib/db";
import {
  getActiveStorageProvider,
  getAllStorageProviders,
  getStorageProviderById,
  getStorageProviders,
  isProviderConfigured,
  type StorageProvider,
} from "@/lib/storage-providers";

export type { StorageProvider } from "@/lib/storage-providers";
export {
  getActiveStorageProvider,
  getAllStorageProviders,
  getStorageProviderById,
  getStorageProviders,
  isProviderConfigured,
} from "@/lib/storage-providers";

const clients = new Map<string, S3Client>();

function clientFor(p: StorageProvider): S3Client {
  const cacheKey = JSON.stringify([
    p.type,
    p.endpoint,
    p.region,
    p.bucket,
    p.accessKeyId,
    p.secretAccessKey,
  ]);
  let client = clients.get(cacheKey);
  if (!client) {
    client = new S3Client({
      region: p.region || "auto",
      ...(p.endpoint ? { endpoint: p.endpoint } : {}),
      credentials: {
        accessKeyId: p.accessKeyId,
        secretAccessKey: p.secretAccessKey,
      },
      // Path style (endpoint/bucket/key) for Neon, R2 and generic
      // S3 clones; virtual-hosted only for AWS S3. Virtual-hosted
      // prepends the bucket to the host (bucket.endpoint-host),
      // which breaks TLS on Neon: its certificate covers only one
      // wildcard label (*.storage...neon.tech), so
      // hatbodol.br-....storage...neon.tech fails hostname
      // verification. The public URL builder already uses
      // endpoint/bucket, so path style keeps them consistent.
      forcePathStyle: p.type !== "s3",
    });
    clients.set(cacheKey, client);
  }
  return client;
}

/** True when the active provider can take uploads. */
export async function isStorageConfigured(): Promise<boolean> {
  const active = await getActiveStorageProvider();
  return Boolean(active && isProviderConfigured(active));
}

/** Public URL of an object on a provider: the configured public
 *  base URL wins, then endpoint/bucket, then the AWS regional host. */
export function publicUrlFor(key: string, p: StorageProvider): string {
  if (p.publicBaseUrl) {
    return `${p.publicBaseUrl.replace(/\/$/, "")}/${key}`;
  }
  if (p.endpoint) {
    return `${p.endpoint.replace(/\/$/, "")}/${p.bucket}/${key}`;
  }
  const region = p.region && p.region !== "auto" ? p.region : "us-east-1";
  return `https://${p.bucket}.s3.${region}.amazonaws.com/${key}`;
}

/** URL prefixes that identify objects of a provider, longest first. */
function urlPrefixes(p: StorageProvider): string[] {
  const prefixes: string[] = [];
  if (p.publicBaseUrl) prefixes.push(p.publicBaseUrl.replace(/\/$/, ""));
  if (p.endpoint) {
    prefixes.push(`${p.endpoint.replace(/\/$/, "")}/${p.bucket}`);
  } else {
    const region =
      p.region && p.region !== "auto" ? p.region : "us-east-1";
    prefixes.push(`https://${p.bucket}.s3.${region}.amazonaws.com`);
    prefixes.push(`https://s3.${region}.amazonaws.com/${p.bucket}`);
  }
  return prefixes.sort((a, b) => b.length - a.length);
}

/** Which provider a public URL belongs to, and the object key in
 *  it. Matches by public base URL / endpoint host. Null when the
 *  URL matches no configured provider (Drive links, local files). */
export async function providerForUrl(
  url: string,
): Promise<{ provider: StorageProvider; key: string } | null> {
  if (!url) return null;
  const providers = await getStorageProviders();
  for (const p of providers) {
    for (const prefix of urlPrefixes(p)) {
      if (url.startsWith(`${prefix}/`)) {
        return { provider: p, key: url.slice(prefix.length + 1) };
      }
    }
  }
  return null;
}

/** Extract the object key from one of our public URLs, or null. */
export async function keyFromPublicUrl(
  url: string,
): Promise<string | null> {
  const found = await providerForUrl(url);
  return found?.key ?? null;
}

async function putRaw(
  p: StorageProvider,
  key: string,
  body: Buffer | Uint8Array,
  contentType: string,
): Promise<void> {
  await clientFor(p).send(
    new PutObjectCommand({
      Bucket: p.bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export interface UploadedObject {
  url: string;
  key: string;
  providerId: string;
  sizeBytes: number;
}

/** Upload to the active provider (or a named one) and register the
 *  file in StoredFile with its provider + size, so usage sums and
 *  later deletes know exactly where it lives. */
export async function uploadObject(opts: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
  providerId?: string;
  kind?: string;
}): Promise<UploadedObject> {
  const provider = opts.providerId
    ? await getStorageProviderById(opts.providerId)
    : await getActiveStorageProvider();
  if (!provider || !isProviderConfigured(provider)) {
    throw new Error("Storage is not configured");
  }
  await putRaw(provider, opts.key, opts.body, opts.contentType);
  const url = publicUrlFor(opts.key, provider);
  const sizeBytes = opts.body.byteLength;
  await registerStoredFile({
    providerId: provider.id,
    key: opts.key,
    url,
    sizeBytes,
    kind: opts.kind ?? "upload",
  });
  return { url, key: opts.key, providerId: provider.id, sizeBytes };
}

/** Record (or refresh) one stored object for usage + delete lookup.
 *  Best-effort: a bookkeeping failure never fails the upload. */
export async function registerStoredFile(opts: {
  providerId: string;
  key: string;
  url: string;
  sizeBytes: number;
  kind: string;
}): Promise<void> {
  try {
    await db.storedFile.upsert({
      where: { key: opts.key },
      update: {
        providerId: opts.providerId,
        url: opts.url,
        sizeBytes: opts.sizeBytes,
        kind: opts.kind,
      },
      create: opts,
    });
  } catch {
    // Usage tracking is approximate by design; never block uploads.
  }
}

async function deleteRaw(p: StorageProvider, key: string): Promise<void> {
  await clientFor(p).send(
    new DeleteObjectCommand({ Bucket: p.bucket, Key: key }),
  );
}

/** Delete an object from the provider it was stored on.
 *  Resolution: explicit providerId, then the StoredFile row for
 *  the key, then — only for legacy files with no record at all —
 *  the active provider. When the recorded provider is in trash or
 *  already purged, the object is NOT deleted (a trashed provider's
 *  files stay undeletable until it is restored) and the StoredFile
 *  row is kept, so restoring makes the file deletable again and
 *  usage stays honest. Deleting from the wrong bucket never
 *  happens. Throws only when the S3 delete itself fails. */
export async function deleteObject(
  key: string,
  providerId?: string | null,
): Promise<void> {
  if (!key) return;
  let recordedId = providerId ?? null;
  if (!recordedId) {
    const row = await db.storedFile
      .findUnique({ where: { key }, select: { providerId: true } })
      .catch(() => null);
    recordedId = row?.providerId ?? null;
  }
  if (recordedId) {
    const all = await getAllStorageProviders();
    const provider = all.find((p) => p.id === recordedId) ?? null;
    if (!provider || provider.deletedAt) return; // trash/purged: keep file + row
    if (!isProviderConfigured(provider)) return; // unconfigured: keep row for later
    await deleteRaw(provider, key);
  } else {
    const active = await getActiveStorageProvider();
    if (active && isProviderConfigured(active)) {
      await deleteRaw(active, key);
    }
  }
  await db.storedFile
    .deleteMany({ where: { key } })
    .catch(() => undefined);
}

/** Delete by public URL: the provider is matched from the URL host
 *  (or the recorded providerId when given), so an old logo or cover
 *  is removed from its own bucket even after the active provider
 *  changed. URLs matching no provider (Drive, local) are ignored. */
export async function deleteObjectByUrl(
  url: string,
  providerId?: string | null,
): Promise<void> {
  if (!url) return;
  const found = await providerForUrl(url);
  if (found) {
    await deleteObject(found.key, providerId ?? found.provider.id);
    return;
  }
  const row = await db.storedFile
    .findFirst({ where: { url }, select: { key: true, providerId: true } })
    .catch(() => null);
  if (row) await deleteObject(row.key, providerId ?? row.providerId);
}

/** Test one provider entry (saved or an unsaved draft) with a tiny
 *  put + delete. Returns ok/error honestly, never a fake success.
 *  The test object is deleted again immediately and is not
 *  registered in StoredFile. */
export async function testStorageConnection(
  target?: StorageProvider | string | null,
): Promise<{ ok: boolean; message: string }> {
  const provider =
    typeof target === "string"
      ? await getStorageProviderById(target)
      : (target ?? (await getActiveStorageProvider()));
  if (!provider || !isProviderConfigured(provider)) {
    return {
      ok: false,
      message:
        "Storage is not configured yet. Fill in the endpoint, bucket and keys in Site Settings > Storage.",
    };
  }
  const key = `__hatbodol_test__/${Date.now()}.txt`;
  try {
    await putRaw(
      provider,
      key,
      Buffer.from("hatbodol-storage-test", "utf8"),
      "text/plain",
    );
    await deleteRaw(provider, key);
    return {
      ok: true,
      message: `Connection OK — wrote and deleted a test object in bucket "${provider.bucket}" (${provider.label}).`,
    };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof Error ? e.message : "Connection failed",
    };
  }
}

/** Real bucket usage, queried with the provider's own credentials:
 *  ListObjectsV2, paginated, capped so a huge bucket cannot hang
 *  the request. `truncated` means the cap was hit and the numbers
 *  are a lower bound. */
export async function listBucketUsage(
  provider: StorageProvider,
): Promise<{ objectCount: number; totalBytes: number; truncated: boolean }> {
  const s3 = clientFor(provider);
  const MAX_PAGES = 100; // 100 x 1000 = 100k objects
  let objectCount = 0;
  let totalBytes = 0;
  let token: string | undefined;
  let truncated = false;
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await s3.send(
      new ListObjectsV2Command({
        Bucket: provider.bucket,
        ContinuationToken: token,
      }),
    );
    for (const obj of res.Contents ?? []) {
      objectCount += 1;
      totalBytes += obj.Size ?? 0;
    }
    if (!res.IsTruncated || !res.NextContinuationToken) {
      token = undefined;
      break;
    }
    token = res.NextContinuationToken;
    if (page === MAX_PAGES - 1) truncated = true;
  }
  return { objectCount, totalBytes, truncated };
}

/** DB-tracked usage per provider (StoredFile sums): fast and
 *  approximate — it counts files this app uploaded and has not
 *  deleted, which is what the usage bars show by default. */
export async function getDbUsageByProvider(): Promise<
  Record<string, { fileCount: number; totalBytes: number }>
> {
  const rows = await db.storedFile
    .groupBy({
      by: ["providerId"],
      _sum: { sizeBytes: true },
      _count: { _all: true },
    })
    .catch(() => []);
  const out: Record<string, { fileCount: number; totalBytes: number }> =
    {};
  for (const r of rows as {
    providerId: string;
    _sum: { sizeBytes: number | null };
    _count: { _all: number };
  }[]) {
    out[r.providerId] = {
      fileCount: r._count._all,
      totalBytes: r._sum.sizeBytes ?? 0,
    };
  }
  return out;
}
