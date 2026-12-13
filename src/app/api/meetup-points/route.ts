// HatBodol — public proposal meetup points.
// GET /api/meetup-points — the admin-configured Bangla + English
// label pairs shown as chips in the proposal modal. Only these
// public labels leave the server; no other setting is exposed. An
// unset or malformed stored value falls back to the seeded
// defaults; a stored empty list stays empty and the modal offers
// only its custom place input. Reading searchParams keeps the
// route dynamic, like /api/support-info.

import {
  DEFAULT_MEETUP_POINTS,
  MEETUP_POINTS_SETTING_KEY,
  parseMeetupPoints,
} from "@/lib/meetup-points";
import { getSetting } from "@/lib/site-settings";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  void searchParams.get("t");
  const raw = await getSetting<unknown>(
    "BASIC",
    MEETUP_POINTS_SETTING_KEY,
    "",
  );
  const points = parseMeetupPoints(raw) ?? DEFAULT_MEETUP_POINTS;
  return Response.json({ points });
}
