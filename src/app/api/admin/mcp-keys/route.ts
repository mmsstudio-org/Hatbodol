// HatBodol — MCP key management API. Super Admin only.
// GET /api/admin/mcp-keys — list keys (never the plain key).
// POST /api/admin/mcp-keys { name } — create a key, returns the
// plain key ONCE; only its SHA-256 hash is stored.

import { auth, currentRole } from "@/auth";
import db from "@/lib/db";
import { generateMcpKey } from "@/lib/mcp-keys";

function isSuperAdmin(role: string | null | undefined) {
  return role === "SUPER_ADMIN";
}

export async function GET() {
  const role = await currentRole();
  if (!isSuperAdmin(role)) {
    return Response.json({ error: "Super Admin only" }, { status: 403 });
  }
  const keys = await db.mcpApiKey.findMany({
    orderBy: { createdAt: "desc" },
    include: { createdBy: { select: { name: true, firstName: true } } },
  });
  return Response.json({
    keys: keys.map((k: Record<string, unknown>) => ({
      id: k.id,
      name: k.name,
      keyPrefix: k.keyPrefix,
      isEnabled: k.isEnabled,
      lastUsedAt: k.lastUsedAt,
      createdAt: k.createdAt,
      createdBy:
        (k.createdBy as { firstName?: string | null; name?: string | null } | null)
          ?.firstName ??
        (k.createdBy as { name?: string | null } | null)?.name ??
        null,
    })),
  });
}

export async function POST(request: Request) {
  const role = await currentRole();
  if (!isSuperAdmin(role)) {
    return Response.json({ error: "Super Admin only" }, { status: 403 });
  }
  const session = await auth();
  let body: { name?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const name = (body.name ?? "").trim();
  if (!name) {
    return Response.json({ error: "name is required" }, { status: 400 });
  }
  const { plain, hash, prefix } = generateMcpKey();
  const created = await db.mcpApiKey.create({
    data: {
      name,
      keyHash: hash,
      keyPrefix: prefix,
      createdById: session?.user?.id ?? null,
    },
  });
  await db.auditLog.create({
    data: {
      actorId: session?.user?.id ?? null,
      action: "mcp_key.create",
      entityType: "McpApiKey",
      entityId: (created as { id: string }).id,
      details: { name },
    },
  });
  return Response.json(
    {
      ok: true,
      id: (created as { id: string }).id,
      name,
      key: plain,
      keyPrefix: prefix,
    },
    { status: 201 },
  );
}
