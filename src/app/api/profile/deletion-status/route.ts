// HatBodol — pending account deletion status for the restore banner,
// plus what the delete dialog needs (2FA enrolled, grace days).

import { auth } from "@/auth";
import db from "@/lib/db";
import {
  deletionDueAt,
  getAccountDeletionGraceDays,
} from "@/lib/account-deletion";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [user, graceDays] = await Promise.all([
    db.user.findUnique({
      where: { id: session.user.id },
      select: { deletionRequestedAt: true, totpEnabled: true },
    }) as Promise<{
      deletionRequestedAt: Date | null;
      totpEnabled: boolean;
    } | null>,
    getAccountDeletionGraceDays(),
  ]);
  if (!user) return Response.json({ error: "User not found" }, { status: 404 });
  return Response.json({
    pending: Boolean(user.deletionRequestedAt),
    deletionRequestedAt: user.deletionRequestedAt?.toISOString() ?? null,
    purgeAt: user.deletionRequestedAt
      ? deletionDueAt(user.deletionRequestedAt, graceDays).toISOString()
      : null,
    graceDays,
    totpEnabled: user.totpEnabled,
  });
}
