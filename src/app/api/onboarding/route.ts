// HatBodol — onboarding save.
// POST /api/onboarding { areaSlug?, lang?, theme? }
// Saves the new user's area, language and theme after Google sign-in.
// The area slug (e.g. "kachijhuli") is resolved to the AddressNode id;
// the area must be effectively enabled (its Division / District /
// Upazila chain must all be on), otherwise the request is rejected.

import { auth } from "@/auth";
import db from "@/lib/db";
import { isEffectivelyEnabled, listAddressNodes } from "@/lib/addresses";

const LANGS = ["bn", "en"] as const;
const THEMES = ["light", "gray", "dark"] as const;

/** GET /api/onboarding — has this user finished onboarding?
 *  Done means an area is saved on their profile. */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { areaId: true },
  });
  return Response.json({ done: Boolean((user as { areaId?: string | null } | null)?.areaId) });
}

export async function POST(request: Request) {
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
    lang?: string;
    theme?: string;
  } = {};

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
    data.areaId = (area as { id: string }).id;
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
