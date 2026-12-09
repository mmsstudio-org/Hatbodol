// HatBodol — admin donation verification.
// GET /api/admin/donations?status=PENDING|VERIFIED|REJECTED|all&page=1
//   Admin / Super Admin. Also returns the month's verified total
//   and the monthly cost setting, for the public meter.

import { adminSession, pageParams } from "@/lib/admin-guard";
import db from "@/lib/db";
import { getSetting } from "@/lib/site-settings";

const STATUSES = ["PENDING", "VERIFIED", "REJECTED"] as const;

export async function GET(request: Request) {
  const gate = await adminSession();
  if (!gate.ok) return gate.response;
  const { searchParams } = new URL(request.url);
  const { page, perPage } = pageParams(request, 10);
  const rawStatus = (searchParams.get("status") ?? "all").trim().toUpperCase();
  const status = (STATUSES as readonly string[]).includes(rawStatus)
    ? rawStatus
    : "all";
  const where: Record<string, unknown> = {};
  if (status !== "ALL") where.status = status;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [items, total, pendingCount, monthSum, monthlyCost] = await Promise.all([
    db.donation.findMany({
      where,
      include: {
        donor: { select: { firstName: true, name: true, email: true } },
        verifiedBy: { select: { firstName: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.donation.count({ where }),
    db.donation.count({ where: { status: "PENDING" } }),
    db.donation.aggregate({
      where: { status: "VERIFIED", createdAt: { gte: monthStart } },
      _sum: { amount: true },
    }),
    getSetting<number>("BASIC", "monthly_cost_bdt", 1200),
  ]);
  return Response.json({
    items: (
      items as {
        id: string;
        senderName: string | null;
        senderNumber: string;
        trxId: string;
        amount: number;
        status: string;
        note: string | null;
        createdAt: Date;
        verifiedAt: Date | null;
        donor: { firstName: string | null; name: string | null; email: string | null } | null;
        verifiedBy: { firstName: string | null; name: string | null } | null;
      }[]
    ).map((d) => ({
      id: d.id,
      senderName: d.senderName,
      senderNumber: d.senderNumber,
      trxId: d.trxId,
      amount: d.amount,
      status: d.status,
      note: d.note,
      createdAt: d.createdAt.toISOString(),
      verifiedAt: d.verifiedAt?.toISOString() ?? null,
      donorName: d.donor?.firstName || d.donor?.name || d.donor?.email || null,
      verifiedByName: d.verifiedBy?.firstName || d.verifiedBy?.name || null,
    })),
    total,
    pendingCount,
    collectedThisMonth: monthSum._sum.amount ?? 0,
    monthlyCost,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}
