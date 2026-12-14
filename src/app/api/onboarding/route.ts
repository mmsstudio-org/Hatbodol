// HatBodol — onboarding save.
// POST /api/onboarding { areaSlug?, lang?, theme? }
// Saves the new user's area, language and theme after Google sign-in.
// The area slug (e.g. "kachijhuli") is resolved to the AddressNode id;
// the area must be effectively enabled (its Division / District /
// Upazila chain must all be on), otherwise the request is rejected.
// areaSlug is OPTIONAL end to end: on a fresh database every address
// node is inactive, so onboarding must complete without an area
// (skip) and the area can be set later in Settings. Every POST sets
// onboardingCompletedAt, with or without an area.

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import db from "@/lib/db";
import { isEffectivelyEnabled, listAddressNodes } from "@/lib/addresses";
import { nextAllowedChangeAt } from "@/lib/display-name";
import { getProfileChangeCooldownDays } from "@/lib/site-settings";

const LANGS = ["bn", "en"] as const;
const THEMES = ["light", "gray", "dark"] as const;

/** GET /api/onboarding — has this user finished onboarding?
 *  Done means onboardingCompletedAt is set. Users from before that
 *  column existed count as done when they already saved an area. */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { areaId: true, onboardingCompletedAt: true },
  });
  const u = user as {
    areaId?: string | null;
    onboardingCompletedAt?: Date | null;
  } | null;
  return Response.json({ done: Boolean(u?.onboardingCompletedAt || u?.areaId) });
}

export async function POST(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: { areaSlug?: unknown; lang?: unknown; theme?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const data: {
    areaId?: string;
    areaChangedAt?: Date;
    lang?: string;
    theme?: string;
    onboardingCompletedAt: Date;
  } = { onboardingCompletedAt: new Date() };

  if (typeof body.areaSlug === "string" && body.areaSlug.length > 0) {
    const area = await db.addressNode.findUnique({
      where: { slug: body.areaSlug },
    });
    if (!area || (area as { level: string }).level !== "AREA") {
      return Response.json({ error: "Unknown area" }, { status: 400 });
    }
    if (
      !(await isEffectivelyEnabled(
        (area as { id: string }).id,
        await listAddressNodes(),
      ))
    ) {
      return Response.json({ error: "Area is not available" }, { status: 400 });
    }
    const newAreaId = (area as { id: string }).id;
    const current = (await db.user.findUnique({
      where: { id: session.user.id },
      select: { areaId: true, areaChangedAt: true },
    })) as { areaId: string | null; areaChangedAt: Date | null } | null;
    if (current?.areaId !== newAreaId) {
      // First set is free; later changes wait out the admin-set
      // cooldown (profile_change_cooldown_days, 0 = off).
      const cooldownDays = await getProfileChangeCooldownDays();
      const nextAllowed = nextAllowedChangeAt(
        current?.areaChangedAt,
        cooldownDays,
      );
      if (nextAllowed) {
        return Response.json(
          {
            error:
              "এলাকা আবার বদলাতে আরও কিছুদিন অপেক্ষা করতে হবে। / You must wait before changing your area again.",
            code: "area_cooldown",
            nextAllowedAt: nextAllowed.toISOString(),
          },
          { status: 403 },
        );
      }
      data.areaId = newAreaId;
      data.areaChangedAt = new Date();
    }
  }
  if (typeof body.lang === "string" && (LANGS as readonly string[]).includes(body.lang)) {
    data.lang = body.lang;
  }
  if (typeof body.theme === "string" && (THEMES as readonly string[]).includes(body.theme)) {
    data.theme = body.theme;
  }

  await db.user.update({ where: { id: session.user.id }, data });
  return Response.json({ ok: true });
}
