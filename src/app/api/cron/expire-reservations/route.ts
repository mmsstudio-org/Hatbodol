// HatBadal — cron: expire 72h reservations.
// Protected by CRON_SECRET (env only):
//   Authorization: Bearer <CRON_SECRET>
// Vercel Cron or any external cron calls this once an hour. It moves
// reservations past 72h with no action to ASSUMED_SOLD. It never
// auto-reactivates a listing.

import { expireReservedListings } from "@/lib/listings";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET ?? "";
  if (!secret || auth !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const moved = await expireReservedListings();
  return Response.json({ ok: true, moved });
}
