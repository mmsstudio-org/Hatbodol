// HatBodol — real home page counts. No invented statistics.
// Cached (docs/cache.md): listing mutations and Purge Cache
// expire the tag, so counts stay correct without a DB hit
// per visitor.
import { connection } from "next/server";
import { getHomeStatsCached } from "@/lib/public-data";

export async function GET() {
  await connection();
  return Response.json(await getHomeStatsCached());
}
