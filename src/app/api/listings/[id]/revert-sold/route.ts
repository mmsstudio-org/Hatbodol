// HatBodol — revert a SOLD listing back to ACTIVE.
// POST /api/listings/[id]/revert-sold { reason?, blockBuyer? }
// Seller, or an admin with the listings permission. blockBuyer
// defaults to true and only applies when the buyer was the one who
// marked it sold; a seller-marked sale never blocks anyone.

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import { adminSession } from "@/lib/admin-guard";
import {
  SoldRevertWindowError,
  revertSoldListing,
} from "@/lib/listings";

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
  let body: { reason?: unknown; blockBuyer?: unknown } = {};
  try {
    body = (await request.json()) as { reason?: unknown; blockBuyer?: unknown };
  } catch {
    body = {};
  }
  const gate = await adminSession({ permission: "admin.listings" });
  try {
    const result = await revertSoldListing(id, session.user.id, {
      reason: body.reason,
      blockBuyer: body.blockBuyer !== false,
      isAdmin: gate.ok,
    });
    return Response.json({ ok: true, blocked: result.blocked });
  } catch (e) {
    if (e instanceof SoldRevertWindowError) {
      return Response.json(
        { error: e.message, code: e.code, deadline: e.deadline },
        { status: 403 },
      );
    }
    return Response.json(
      { error: (e as Error).message || "Could not revert the sale" },
      { status: 400 },
    );
  }
}
