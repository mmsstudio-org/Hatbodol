// HatBodol — cancel a pending soft account deletion.

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import db from "@/lib/db";
import { restoreAccount } from "@/lib/account-deletion";

export async function POST(request: Request) {
  const guard = guardJsonMutation(request);
  if (guard) return guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = (await db.user.findUnique({
    where: { id: session.user.id },
    select: { deletionRequestedAt: true },
  })) as { deletionRequestedAt: Date | null } | null;
  if (!user) return Response.json({ error: "User not found" }, { status: 404 });
  if (!user.deletionRequestedAt) {
    return Response.json(
      { error: "No pending deletion", code: "not_pending" },
      { status: 409 },
    );
  }
  await restoreAccount(session.user.id);
  return Response.json({ ok: true });
}
