// HatBodol — MCP key management API (one key).
// PATCH /api/admin/mcp-keys/[id] { isEnabled }
// DELETE /api/admin/mcp-keys/[id] — revoke (deletes the hash, so
// the key stops working immediately).
// Super Admin only.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { requireTotpWindow } from "@/lib/totp";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const { id } = await params;
  let body: { isEnabled?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body.isEnabled !== "boolean") {
    return Response.json({ error: "isEnabled must be a boolean" }, { status: 400 });
  }
  const updated = await db.mcpApiKey.update({
    where: { id },
    data: { isEnabled: body.isEnabled },
  });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: body.isEnabled ? "mcp_key.enable" : "mcp_key.disable",
      entityType: "McpApiKey",
      entityId: id,
      details: { name: (updated as { name: string }).name },
    },
  });
  return Response.json({ ok: true, isEnabled: (updated as { isEnabled: boolean }).isEnabled });
}

export async function DELETE(
  _request: Request,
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
  const row = await db.mcpApiKey.findUnique({ where: { id }, select: { name: true } });
  if (!row) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  await db.mcpApiKey.delete({ where: { id } });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "mcp_key.delete",
      entityType: "McpApiKey",
      entityId: id,
      details: { name: (row as { name: string }).name },
    },
  });
  return Response.json({ ok: true });
}
