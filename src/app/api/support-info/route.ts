// HatBodol — public support info + donation submission (Phase 5).
// GET /api/support-info — monthly cost (BASIC setting), this month's
//   verified donation total, and the bKash number (TECHNICAL setting).
//   The bKash number is public by design: donors need it to send
//   money. When it is not set yet, the page says so instead of
//   showing a made-up number. Reading searchParams keeps the route
//   dynamic (never prerendered with frozen numbers).
// POST lives at /api/donations (see src/app/api/donations/route.ts).

import db from "@/lib/db";
import { getSetting } from "@/lib/site-settings";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  void searchParams.get("t");
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [monthlyCost, bkashNumber, bkashName, monthSum] = await Promise.all([
    getSetting<number>("BASIC", "monthly_cost_bdt", 1200),
    getSetting<string>("TECHNICAL", "bkash_number", ""),
    getSetting<string>("TECHNICAL", "bkash_account_name", ""),
    db.donation.aggregate({
      where: { status: "VERIFIED", createdAt: { gte: monthStart } },
      _sum: { amount: true },
    }),
  ]);
  return Response.json({
    monthlyCost,
    collected: monthSum._sum.amount ?? 0,
    bkashNumber: bkashNumber || null,
    bkashAccountName: bkashName || null,
  });
}
