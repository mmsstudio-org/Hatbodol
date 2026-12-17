// HatBadal — my push status (signed-in only).
// GET /api/push/status returns configured booleans (never secret
// values), the user's master toggle and their device token count.

import { auth } from "@/auth";
import db from "@/lib/db";
import { pushConfiguredStatus } from "@/lib/push";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  void new URL(request.url).searchParams.get("t");
  const [user, tokenCount] = await Promise.all([
    db.user.findUnique({
      where: { id: session.user.id },
      select: { pushNotificationsEnabled: true },
    }),
    db.pushToken.count({ where: { userId: session.user.id } }),
  ]);
  return Response.json({
    ...pushConfiguredStatus(),
    enabled:
      (user as { pushNotificationsEnabled: boolean } | null)
        ?.pushNotificationsEnabled ?? true,
    tokenCount,
  });
}
