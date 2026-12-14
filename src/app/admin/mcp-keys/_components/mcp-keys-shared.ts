// HatBodol — MCP keys shared types, constants and helpers.
// Split out of McpKeysClient.tsx; behaviour unchanged.

import type { McpScope } from "@/lib/mcp-scopes";

// The keys API has no paging (keys are few and Super Admin only);
// the list still paginates client-side with the shared component,
// 10 per page, like every other admin list.
export const PER_PAGE = 10;
export const NAME_MAX = 80;

export interface McpKey {
  id: string;
  name: string;
  permissions: McpScope[];
  keyPrefix: string;
  isEnabled: boolean;
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  createdBy: string | null;
}

/** Expiry choices for the create/edit modal. "keep" only appears in
 *  edit mode (leave the current expiry untouched). */
export const EXPIRY_OPTIONS: { value: string; bn: string; en: string }[] = [
  { value: "keep", bn: "অপরিবর্তিত রাখুন", en: "Keep current expiry" },
  { value: "0", bn: "কখনো মেয়াদ শেষ হবে না", en: "Never expires" },
  { value: "7", bn: "৭ দিন", en: "7 days" },
  { value: "30", bn: "৩০ দিন", en: "30 days" },
  { value: "90", bn: "৯০ দিন", en: "90 days" },
  { value: "365", bn: "১ বছর", en: "1 year" },
];


/** Human label for a key's expiry, with an "expired" flag. */
export function expiryInfo(expiresAt: string | null): { expired: boolean; label: string } {
  if (!expiresAt) return { expired: false, label: "never" };
  return { expired: Date.parse(expiresAt) <= Date.now(), label: expiresAt };
}
