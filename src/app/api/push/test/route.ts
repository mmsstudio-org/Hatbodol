// HatBadal — send a test push to my own devices (signed-in only).
// POST /api/push/test. No in-app notification row is created.

import { auth } from "@/auth";
import { sendPushToUser } from "@/lib/push";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await sendPushToUser(session.user.id, {
    titleBn: "হাতবদল টেস্ট নোটিফিকেশন",
    titleEn: "HatBadal test notification",
    bodyBn: "পুশ নোটিফিকেশন ঠিকমতো কাজ করছে।",
    bodyEn: "Push notifications are working.",
    type: "TEST",
    url: "/notifications",
  });
  return Response.json({ ok: result.sent > 0, ...result });
}
