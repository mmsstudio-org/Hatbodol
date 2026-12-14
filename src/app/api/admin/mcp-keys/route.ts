// HatBodol — MCP key management API. Super Admin only.
// GET /api/admin/mcp-keys — list keys (never the plain key;
// POST /api/admin/mcp-keys { name } — create a key, returns the
// plain key ONCE; its SHA-256 hash (for auth) and its encrypted
// cipher (for later reveal) are stored.

import { adminSession } from "@/lib/admin-guard";
import { effectiveDisplayName } from "@/lib/display-name";
import db from "@/lib/db";
import { generateMcpKey, mcpKeyExpiresAt } from "@/lib/mcp-keys";
import {
  DEFAULT_MCP_SCOPES,
  effectiveMcpScopes,
  encodeMcpScopes,
  normalizeMcpScopes,
} from "@/lib/mcp-scopes";

export async function GET() {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const keys = await db.mcpApiKey.findMany({
    orderBy: { createdAt: "desc" },
    include: { createdBy: { select: { name: true, firstName: true, displayName: true } } },
  });
  return Response.json({
    keys: keys.map((k: Record<string, unknown>) => ({
      id: k.id,
      name: k.name,
      keyPrefix: k.keyPrefix,
      isEnabled: k.isEnabled,
      permissions: effectiveMcpScopes(k.permissions),
      lastUsedAt: k.lastUsedAt,
      expiresAt: k.expiresAt,
      createdAt: k.createdAt,
      createdBy: effectiveDisplayName(
        (k.createdBy as {
          firstName?: string | null;
          name?: string | null;
          displayName?: string | null;
        } | null) ?? {},
      ),
    })),
  });
}

export async function POST(request: Request) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  let body: { name?: string; permissions?: unknown; expiresInDays?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const name = (body.name ?? "").trim();
  if (!name || name.length > 80) {
    return Response.json({ error: "name is required (max 80 characters)" }, { status: 400 });
  }
  const permissions =
    body.permissions === undefined
      ? DEFAULT_MCP_SCOPES
      : normalizeMcpScopes(body.permissions);
  if (!permissions) {
    return Response.json({ error: "Unknown permission scope" }, { status: 400 });
  }
  const expiry = mcpKeyExpiresAt(body.expiresInDays);
  if (!expiry.ok) {
    return Response.json(
      { error: "expiresInDays must be a whole number of days (0 = never expire)" },
      { status: 400 },
    );
  }
  const { plain, hash, cipher, prefix } = generateMcpKey();
  const created = await db.mcpApiKey.create({
    data: {
      name,
      keyHash: hash,
      keyCipher: cipher,
      keyPrefix: prefix,
      permissions: encodeMcpScopes(permissions),
      createdById: gate.session.user.id,
      expiresAt: expiry.at,
    },
  });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "mcp_key.create",
      entityType: "McpApiKey",
      entityId: (created as { id: string }).id,
      details: { name, permissions },
    },
  });
  return Response.json(
    {
      ok: true,
      id: (created as { id: string }).id,
      name,
      key: plain,
      keyPrefix: prefix,
      permissions,
    },
    { status: 201 },
  );
}
