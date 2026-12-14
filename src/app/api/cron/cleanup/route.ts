// HatBodol — cron: garbage cleanup (stale push tokens, old sold
// listing images). Protected by CRON_SECRET like the other crons:
//   Authorization: Bearer <CRON_SECRET>
// Scheduled daily in vercel.json. Batch limited and idempotent.

import { runCleanup } from "@/lib/cleanup";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET ?? "";
  if (!secret || auth !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await runCleanup(null);
  return Response.json({ ok: true, ...result });
}
