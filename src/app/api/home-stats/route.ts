// HatBodol — real home page counts. No invented statistics.
import { connection } from "next/server";
import db from "@/lib/db";
import { listAvailableAddresses } from "@/lib/addresses";

export async function GET() {
  await connection();
  const [activeListings, students, completedExchanges, addresses] =
    await Promise.all([
      db.listing.count({ where: { status: "ACTIVE" } }),
      db.user.count(),
      db.listing.count({ where: { status: "SOLD" } }),
      listAvailableAddresses(),
    ]);
  const areas = addresses.filter((a) => a.level === "AREA").length;
  return Response.json({ activeListings, students, areas, completedExchanges });
}
