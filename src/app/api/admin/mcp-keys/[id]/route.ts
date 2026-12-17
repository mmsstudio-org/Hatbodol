// HatBadal — MCP key management API (one key).
// PATCH /api/admin/mcp-keys/[id] { name?, permissions?, isEnabled? }
// Name edits are free; permission changes need the TOTP window.
// DELETE /api/admin/mcp-keys/[id] — revoke (deletes the hash, so
// the key stops working immediately).
// Super Admin only.

import { adminSession } from "@/lib/admin-guard";
import { Prisma } from "@prisma/client";
import db from "@/lib/db";
import { requireTotpWindow } from "@/lib/totp";
import { mcpKeyExpiresAt } from "@/lib/mcp-keys";
import {
  effectiveMcpScopes,
  encodeMcpScopes,
  normalizeMcpScopes,
} from "@/lib/mcp-scopes";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession(true);
  if (!gate.ok) return gate.response;
  const { id } = await params;
  let body: { name?: unknown; permissions?: unknown; isEnabled?: unknown; expiresInDays?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const data: { name?: string; permissions?: string[]; isEnabled?: boolean; expiresAt?: Date | null } = {};
  if (body.name !== undefined) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 80) {
      return Response.json(
        { error: "name is required (max 80 characters)" },
        { status: 400 },
      );
    }
    data.name = name;
  }
  let permissions: string[] | undefined;
  if (body.permissions !== undefined) {
    const normalized = normalizeMcpScopes(body.permissions);
    if (!normalized) {
      return Response.json(
        { error: "Unknown permission scope" },
        { status: 400 },
      );
    }
    permissions = normalized;
    data.permissions = encodeMcpScopes(normalized);
  }
  if (body.isEnabled !== undefined) {
    if (typeof body.isEnabled !== "boolean") {
      return Response.json(
        { error: "isEnabled must be a boolean" },
        { status: 400 },
      );
    }
    data.isEnabled = body.isEnabled;
  }
  let expiryChanged = false;
  if (body.expiresInDays !== undefined) {
    const expiry = mcpKeyExpiresAt(body.expiresInDays);
    if (!expiry.ok) {
      return Response.json(
        { error: "expiresInDays must be a whole number of days (0 = never expire)" },
        { status: 400 },
      );
    }
    data.expiresAt = expiry.at;
    expiryChanged = true;
  }
  if (Object.keys(data).length === 0) {
    return Response.json({ error: "Nothing to update" }, { status: 400 });
  }
  const existing = await db.mcpApiKey.findUnique({
    where: { id },
    select: { name: true, permissions: true },
  });
  if (!existing) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  // Permission and expiry changes are sensitive: fresh TOTP window.
  if (permissions !== undefined || expiryChanged) {
    const totp = await requireTotpWindow(gate.session.user.id);
    if (!totp.ok) {
      return Response.json(
        { error: "TOTP verification required", needTwoFactor: true },
        { status: 403 },
      );
    }
  }
  const updated = await db.mcpApiKey.update({ where: { id }, data });
  const u = updated as {
    name: string;
    isEnabled: boolean;
    permissions: unknown;
  };
  const audit = async (action: string, details: Record<string, unknown>) =>
    db.auditLog.create({
      data: {
        actorId: gate.session.user.id,
        action,
        entityType: "McpApiKey",
        entityId: id,
        details: details as Prisma.InputJsonValue,
      },
    });
  if (data.name !== undefined && data.name !== (existing as { name: string }).name) {
    await audit("mcp_key.rename", {
      from: (existing as { name: string }).name,
      to: u.name,
    });
  }
  if (permissions !== undefined) {
    await audit("mcp_key.permissions", {
      name: u.name,
      from: effectiveMcpScopes(
        (existing as { permissions?: unknown }).permissions,
      ),
      to: permissions,
    });
  }
  if (body.isEnabled !== undefined) {
    await audit(body.isEnabled ? "mcp_key.enable" : "mcp_key.disable", {
      name: u.name,
    });
  }
  if (expiryChanged) {
    await audit("mcp_key.expiry", {
      name: u.name,
      expiresAt: data.expiresAt ? data.expiresAt.toISOString() : null,
    });
  }
  return Response.json({
    ok: true,
    name: u.name,
    isEnabled: u.isEnabled,
    permissions: effectiveMcpScopes(u.permissions),
  });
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
