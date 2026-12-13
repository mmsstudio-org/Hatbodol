// HatBodol — storage provider types, client-safe.
// Split from src/lib/storage-providers.ts so the admin editor can
// import the type list without pulling server-only code (site
// settings, database, next/cache) into the client bundle.

export type StorageProviderType = "r2" | "neon" | "s3" | "s3-compatible";

export const STORAGE_PROVIDER_TYPES: {
  value: StorageProviderType;
  labelBn: string;
  labelEn: string;
}[] = [
  { value: "r2", labelBn: "Cloudflare R2", labelEn: "Cloudflare R2" },
  { value: "neon", labelBn: "Neon Storage", labelEn: "Neon Storage" },
  { value: "s3", labelBn: "AWS S3", labelEn: "AWS S3" },
  {
    value: "s3-compatible",
    labelBn: "অন্য S3-সামঞ্জস্যপূর্ণ",
    labelEn: "Other S3-compatible",
  },
];
