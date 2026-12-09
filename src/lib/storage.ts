// HatBodol — S3-compatible storage abstraction.
// Works with Neon Object Storage and with Cloudflare R2, and with any
// other S3-compatible store, by changing Site Settings only. No
// provider name, endpoint, bucket or key lives in env or in code:
//   Site Settings > Technical: storage_provider, storage_endpoint,
//   storage_region, storage_bucket, storage_access_key_id,
//   storage_secret_access_key, storage_public_base_url.
// Secrets are stored encrypted (ENCRYPTION_KEY) and decrypted
// server-side only. Settings are cached for up to 7 days, purged
// from Site Settings, so config loads are cheap.
// Uploaded files live under: listings/<listingId>/<file>, or
// site/<key> for logo / favicon. Replacing a logo/favicon deletes the
// old object first (see deleteObject + replaceSiteAsset).

import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import {
  getSecretSetting,
  getSetting,
} from "@/lib/site-settings";

export interface StorageConfig {
  provider: string;
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl: string;
}

export async function getStorageConfig(): Promise<StorageConfig> {
  return {
    provider: await getSetting("TECHNICAL", "storage_provider", "r2"),
    endpoint: await getSetting("TECHNICAL", "storage_endpoint", ""),
    region: await getSetting("TECHNICAL", "storage_region", "auto"),
    bucket: await getSetting("TECHNICAL", "storage_bucket", "hatbodol"),
    accessKeyId: await getSecretSetting("TECHNICAL", "storage_access_key_id"),
    secretAccessKey: await getSecretSetting(
      "TECHNICAL",
      "storage_secret_access_key",
    ),
    publicBaseUrl: await getSetting(
      "TECHNICAL",
      "storage_public_base_url",
      "",
    ),
  };
}

export async function isStorageConfigured(): Promise<boolean> {
  const c = await getStorageConfig();
  return Boolean(
    c.endpoint && c.bucket && c.accessKeyId && c.secretAccessKey,
  );
}

let client: S3Client | null = null;
let clientKey = "";

async function getStorageClient(): Promise<S3Client> {
  const c = await getStorageConfig();
  const key = JSON.stringify(c);
  if (!client || clientKey !== key) {
    client = new S3Client({
      region: c.region || "auto",
      endpoint: c.endpoint,
      credentials: {
        accessKeyId: c.accessKeyId,
        secretAccessKey: c.secretAccessKey,
      },
      forcePathStyle: false,
    });
    clientKey = key;
  }
  return client;
}

export async function publicUrlFor(key: string): Promise<string> {
  const c = await getStorageConfig();
  if (c.publicBaseUrl) return `${c.publicBaseUrl.replace(/\/$/, "")}/${key}`;
  const endpoint = c.endpoint.replace(/\/$/, "");
  return `${endpoint}/${c.bucket}/${key}`;
}

export async function uploadObject(opts: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
}): Promise<string> {
  const s3 = await getStorageClient();
  const c = await getStorageConfig();
  await s3.send(
    new PutObjectCommand({
      Bucket: c.bucket,
      Key: opts.key,
      Body: opts.body,
      ContentType: opts.contentType,
    }),
  );
  return publicUrlFor(opts.key);
}

export async function deleteObject(key: string): Promise<void> {
  if (!key) return;
  const s3 = await getStorageClient();
  const c = await getStorageConfig();
  await s3.send(
    new DeleteObjectCommand({
      Bucket: c.bucket,
      Key: key,
    }),
  );
}

/** Test the configured storage with a tiny put + delete. Returns
 *  ok/error honestly: unconfigured storage, a wrong endpoint, bad
 *  keys or a missing bucket all come back as { ok: false } with the
 *  provider's message, never a fake success. The test object is
 *  deleted again immediately. */
export async function testStorageConnection(): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!(await isStorageConfigured())) {
    return {
      ok: false,
      message:
        "Storage is not configured yet. Fill in the endpoint, bucket and keys in Site Settings > Technical.",
    };
  }
  const key = `__hatbodol_test__/${Date.now()}.txt`;
  try {
    await uploadObject({
      key,
      body: Buffer.from("hatbodol-storage-test", "utf8"),
      contentType: "text/plain",
    });
    await deleteObject(key);
    const c = await getStorageConfig();
    return {
      ok: true,
      message: `Connection OK — wrote and deleted a test object in bucket "${c.bucket}" (${c.provider}).`,
    };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof Error ? e.message : "Connection failed",
    };
  }
}

/** Extract the object key from one of our public URLs, or null. */
export async function keyFromPublicUrl(url: string): Promise<string | null> {
  const c = await getStorageConfig();
  const prefixes = [
    c.publicBaseUrl,
    `${c.endpoint}/${c.bucket}`,
  ].filter(Boolean);
  for (const prefix of prefixes) {
    if (url.startsWith(prefix)) {
      return url.slice(prefix.length).replace(/^\//, "");
    }
  }
  return null;
}
