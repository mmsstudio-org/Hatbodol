// HatBodol — MCP API keys.
// Only a Super Admin creates keys (Admin > MCP Keys). The plain key
// is shown once at creation; its SHA-256 hash is used for auth and
// the plain key is also stored encrypted (ENCRYPTION_KEY) so a Super
// Admin can re-view it later via the reveal endpoint (Step 5).
// The key is kept in the URL (?key=) for MCP clients as a required
// integration surface, and in the Authorization header.

import { randomBytes, createHash } from "node:crypto";
import db from "@/lib/db";
import { decryptSecret, encryptSecret } from "@/lib/encryption";
import { effectiveMcpScopes, type McpScope } from "@/lib/mcp-scopes";

export const MCP_KEY_PREFIX = "hb_mcp_";

/** Allowed key lifetimes in days. 0 = never expires. */
export const MCP_KEY_EXPIRY_DAYS = [7, 30, 90, 365, 0] as const;

/** Validate an expiry choice and turn it into a Date (or null). */
export function mcpKeyExpiresAt(days: unknown): { ok: boolean; at: Date | null } {
  if (days === null || days === undefined || days === "" ) return { ok: true, at: null };
  const n = Number(days);
  if (!Number.isInteger(n) || n < 0) return { ok: false, at: null };
  if (n === 0) return { ok: true, at: null };
  return { ok: true, at: new Date(Date.now() + n * 24 * 60 * 60 * 1000) };
}

export function generateMcpKey(): { plain: string; hash: string; cipher: string; prefix: string } {
  const plain = `${MCP_KEY_PREFIX}${randomBytes(24).toString("hex")}`;
  return { plain, hash: hashMcpKey(plain), cipher: encryptSecret(plain), prefix: plain.slice(0, 12) };
}

/** Decrypt a stored key cipher back to the plain key (reveal only).
 *  Returns null when the cipher cannot be decrypted. */
export function decryptMcpKey(cipher: string): string | null {
  try {
    return decryptSecret(cipher);
  } catch {
    return null;
  }
}

export function hashMcpKey(plain: string): string {
  return createHash("sha256").update(plain).digest("hex");
}

export interface ValidMcpKey {
  id: string;
  name: string;
  permissions: McpScope[];
}

/** Validates a key from the URL or the Authorization header.
 *  Returns the key record when it exists and is enabled, and stamps
 *  lastUsedAt. Returns null for anything else. */
export async function validateMcpKey(
  plain: string | null | undefined,
): Promise<ValidMcpKey | null> {
  if (!plain || !plain.startsWith(MCP_KEY_PREFIX)) return null;
  const row = await db.mcpApiKey.findUnique({
    where: { keyHash: hashMcpKey(plain) },
    select: { id: true, name: true, isEnabled: true, permissions: true, expiresAt: true },
  });
  if (!row) return null;
  const r = row as { id: string; name: string; isEnabled: boolean; permissions: unknown; expiresAt: Date | null };
  if (!r.isEnabled) return null;
  if (r.expiresAt && r.expiresAt.getTime() <= Date.now()) return null;
  await db.mcpApiKey.update({
    where: { id: r.id },
    data: { lastUsedAt: new Date() },
  });
  return {
    id: r.id,
    name: r.name,
    // Effective scopes: stored scopes plus the implicit new read
    // scopes (see src/lib/mcp-scopes.ts for the exact rule).
    permissions: effectiveMcpScopes(r.permissions),
  };
}

/** Pulls the key out of a request: ?key= first, then
 *  Authorization: Bearer <key>. */
export function extractMcpKey(request: Request): string | null {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get("key");
  if (fromQuery) return fromQuery;
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1] : null;
}
