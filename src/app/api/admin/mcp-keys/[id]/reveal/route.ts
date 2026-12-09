// HatBodol — MCP key reveal API (Batch 2 Step 5).
// POST /api/admin/mcp-keys/[id]/reveal — re-view a key's plain text.
// Super Admin only, and requires the 15-minute TOTP window from
// Step 2 (403 needTwoFactor when expired). Audit-logged as
// mcp_key.reveal. The plain key is NEVER written to the audit log.
// Keys created before the cipher field existed have no cipher and
// can never be revealed: the API answers 400 revealUnsupported and
// the UI tells the user to rotate (delete + create a new key).

import { auth, currentRole } from "@/auth";
import db from "@/lib/db";
import { decryptMcpKey } from "@/lib/mcp-keys";
import { requireTotpWindow } from "@/lib/totp";

function isSuperAdmin(role: string | null | undefined) {
  return role === "SUPER_ADMIN";
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const role = await currentRole();
  if (!isSuperAdmin(role)) {
    return Response.json({ error: "Super Admin only" }, { status: 403 });
  }
  const session = await auth();
  const totp = await requireTotpWindow(session?.user?.id ?? "");
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  const { id } = await params;
  const row = await db.mcpApiKey.findUnique({
    where: { id },
    select: { name: true, keyCipher: true },
  });
  if (!row) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  const plain = decryptMcpKey((row as { keyCipher: string | null }).keyCipher);
  if (!plain) {
    return Response.json(
      {
        error: "This key was created before reveal support and cannot be revealed",
        revealUnsupported: true,
      },
      { status: 400 },
    );
  }
  await db.auditLog.create({
    data: {
      actorId: session?.user?.id ?? null,
      action: "mcp_key.reveal",
      entityType: "McpApiKey",
      entityId: id,
      details: { name: (row as { name: string }).name },
    },
  });
  return Response.json({ ok: true, key: plain });
}
