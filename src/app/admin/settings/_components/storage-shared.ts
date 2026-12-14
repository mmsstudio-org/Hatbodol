// HatBodol — storage provider shared types and helpers.
// Split out of StorageProvidersEditor.tsx; behaviour unchanged.

import { num } from "@/lib/i18n";
import type { StorageProviderType } from "@/lib/storage-provider-types";

export interface ProviderRow {
  id: string;
  label: string;
  type: StorageProviderType;
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBaseUrl: string;
  capacityGb: number;
  active: boolean;
  deletedAt: string | null;
  fileCount: number;
  usedBytes: number;
  daysLeft?: number;
}

export const MAX_PROVIDERS = 10;
export const inputCls =
  "w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent";
export const labelCls = "text-[13px] font-medium";

export function humanSize(bytes: number, lang: "bn" | "en"): string {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = Math.max(0, bytes);
  let unit = 0;
  while (value >= 1000 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  const text =
    unit === 0
      ? String(Math.round(value))
      : value >= 100
        ? value.toFixed(0)
        : value >= 10
          ? value.toFixed(1)
          : value.toFixed(2);
  return `${num(text, lang)} ${units[unit]}`;
}
