// HatBodol — MCP API keys.
// Only a Super Admin creates keys (Admin > MCP Keys). The plain key
// is shown once at creation; its SHA-256 hash is used for auth and
// the plain key is also stored encrypted (ENCRYPTION_KEY) so a Super
// Admin can re-view it later via the reveal endpoint (Step 5).
// Clients send the key either in the URL
// (/api/mcp?key=hb_mcp_...) or in the Authorization header
// (Bearer hb_mcp_...).

import { randomBytes, createHash } from "node:crypto";
import db from "@/lib/db";
import { decryptSecret, encryptSecret } from "@/lib/encryption";
import { effectiveMcpScopes, type McpScope } from "@/lib/mcp-scopes";

export const MCP_KEY_PREFIX = "hb_mcp_";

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
    select: { id: true, name: true, isEnabled: true, permissions: true },
  });
  if (!row || !row.isEnabled) return null;
  await db.mcpApiKey.update({
    where: { id: (row as { id: string }).id },
    data: { lastUsedAt: new Date() },
  });
  return {
    id: (row as { id: string }).id,
    name: (row as { name: string }).name,
    // Effective scopes: stored scopes plus the implicit new read
    // scopes (see src/lib/mcp-scopes.ts for the exact rule).
    permissions: effectiveMcpScopes(
      (row as { permissions?: unknown }).permissions,
    ),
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
