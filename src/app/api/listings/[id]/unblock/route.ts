// HatBodol — unblock a buyer on one listing (seller or admin).
// POST /api/listings/[id]/unblock { buyerId }

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import { unblockBuyer } from "@/lib/proposals";
import { adminSession } from "@/lib/admin-guard";

export async function POST(
  request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await props.params;
  let body: { buyerId?: unknown };
  try {
    body = (await request.json()) as { buyerId?: unknown };
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const buyerId = typeof body.buyerId === "string" ? body.buyerId.trim() : "";
  if (!buyerId) {
    return Response.json({ error: "buyerId is required" }, { status: 400 });
  }
  const gate = await adminSession({ permission: "admin.listings" });
  try {
    await unblockBuyer(id, buyerId, session.user.id, gate.ok);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: (e as Error).message || "Could not unblock" },
      { status: 400 },
    );
  }
}
