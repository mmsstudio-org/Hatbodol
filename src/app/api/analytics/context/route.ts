// HatBodol — Firebase Analytics user context.
// GET /api/analytics/context — signed in. Returns ONLY the
// non-PII fields Analytics user properties need: role, saved
// language/theme, home area slug, phone-verified boolean and
// account creation time (to tell a fresh sign_up from a login).
// Name, email, phone and address are never returned here.

import { auth } from "@/auth";
import db from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      role: true,
      lang: true,
      theme: true,
      phoneVerifiedAt: true,
      createdAt: true,
      areaId: true,
      onboardingCompletedAt: true,
      area: { select: { slug: true } },
    },
  });
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }
  const u = user as {
    role: string;
    lang: string;
    theme: string;
    phoneVerifiedAt: Date | null;
    createdAt: Date;
    areaId: string | null;
    onboardingCompletedAt: Date | null;
    area: { slug: string } | null;
  };
  return Response.json({
    role: u.role,
    language: u.lang,
    theme: u.theme,
    homeAreaSlug: u.area?.slug ?? null,
    phoneVerified: Boolean(u.phoneVerifiedAt),
    accountCreatedAt: u.createdAt.toISOString(),
    onboardingDone: Boolean(u.onboardingCompletedAt || u.areaId),
  });
}
