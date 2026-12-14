// HatBodol — rotate an MCP key.
// POST /api/admin/mcp-keys/[id]/rotate { expiresInDays? }
// Creates a NEW key with the same name and permissions, disables the
// old key atomically, and returns the new plain key ONCE. Super Admin
// only; requires the fresh TOTP window (revokes a live credential).
// The old key stops working immediately, so a leaked key is replaced
// without losing the client's name/permission setup.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { requireTotpWindow } from "@/lib/totp";
import { generateMcpKey, mcpKeyExpiresAt } from "@/lib/mcp-keys";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const totp = await requireTotpWindow(gate.session.user.id);
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  const { id } = await params;
  let body: { expiresInDays?: unknown } = {};
  try {
    body = (await request.json()) as { expiresInDays?: unknown };
  } catch {
    body = {};
  }
  const existing = await db.mcpApiKey.findUnique({
    where: { id },
    select: { name: true, permissions: true, expiresAt: true },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  const e = existing as {
    name: string;
    permissions: unknown;
    expiresAt: Date | null;
  };
  // Reuse the old key's lifetime unless the caller picks a new one.
  const expiry =
    body.expiresInDays === undefined
      ? { ok: true, at: e.expiresAt }
      : mcpKeyExpiresAt(body.expiresInDays);
  if (!expiry.ok) {
    return Response.json(
      { error: "expiresInDays must be a whole number of days (0 = never expire)" },
      { status: 400 },
    );
  }
  const { plain, hash, cipher, prefix } = generateMcpKey();
  const created = await db.$transaction(async (tx) => {
    await tx.mcpApiKey.update({
      where: { id },
      data: { isEnabled: false },
    });
    return tx.mcpApiKey.create({
      data: {
        name: e.name,
        keyHash: hash,
        keyCipher: cipher,
        keyPrefix: prefix,
        permissions: (e.permissions ?? []) as string[],
        createdById: gate.session.user.id,
        expiresAt: expiry.at,
      },
    });
  });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "mcp_key.rotate",
      entityType: "McpApiKey",
      entityId: (created as { id: string }).id,
      details: {
        name: e.name,
        rotatedFrom: id,
        expiresAt: expiry.at ? expiry.at.toISOString() : null,
      },
    },
  });
  return Response.json(
    {
      ok: true,
      id: (created as { id: string }).id,
      name: e.name,
      key: plain,
      keyPrefix: prefix,
      expiresAt: expiry.at,
    },
    { status: 201 },
  );
}
