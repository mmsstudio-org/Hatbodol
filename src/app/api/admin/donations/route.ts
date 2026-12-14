// HatBodol — admin donor list.
// GET /api/admin/donations?q=&page= — Admin / Super Admin. Donor
// records, newest first, with search (name / TrxID) and
// pagination. Amount and server-verified time are admin-only. The
// The response also carries verified totals for the last 7 and
// 30 days (count and amount, independent of the search filter).
// The response carries the TrxID and the
// donor's account email (via the donor relation) so the admin panel
// can show who each record belongs to; email never leaves the
// admin API.

import { adminSession, pageParams } from "@/lib/admin-guard";
import { effectiveDisplayName } from "@/lib/display-name";
import db from "@/lib/db";

export async function GET(request: Request) {
  const gate = await adminSession({ permission: "admin.donations" });
  if (!gate.ok) return gate.response;
  const { searchParams } = new URL(request.url);
  const { page, perPage } = pageParams(request, 10);
  const q = (searchParams.get("q") ?? "").trim();
  const where: Record<string, unknown> = {};
  if (q) {
    where.OR = [
      { senderName: { contains: q, mode: "insensitive" } },
      { trxId: { contains: q, mode: "insensitive" } },
    ];
  }
  const now = Date.now();
  const verifiedSince = (days: number) => ({
    status: "VERIFIED" as const,
    createdAt: { gte: new Date(now - days * 24 * 60 * 60 * 1000) },
  });
  const [items, total, last7, last30] = await Promise.all([
    db.donation.findMany({
      where,
      include: {
        donor: { select: { firstName: true, displayName: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.donation.count({ where }),
    db.donation.aggregate({
      where: verifiedSince(7),
      _count: { _all: true },
      _sum: { amount: true },
    }),
    db.donation.aggregate({
      where: verifiedSince(30),
      _count: { _all: true },
      _sum: { amount: true },
    }),
  ]);
  return Response.json({
    items: (
      items as {
        id: string;
        senderName: string | null;
        amount: number | null;
        trxId: string;
        status: string;
        verifiedAt: Date | null;
        createdAt: Date;
        donor: { firstName: string | null; name: string | null; email: string | null } | null;
      }[]
    ).map((d) => ({
      id: d.id,
      senderName: d.senderName,
      amount: d.amount,
      trxId: d.trxId,
      status: d.status,
      verifiedAt: d.verifiedAt?.toISOString() ?? null,
      createdAt: d.createdAt.toISOString(),
      donorName: effectiveDisplayName(d.donor ?? {}) || d.donor?.email || null,
      donorEmail: d.donor?.email ?? null,
    })),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
    summary: {
      last7: { count: last7._count._all, amount: last7._sum.amount ?? 0 },
      last30: { count: last30._count._all, amount: last30._sum.amount ?? 0 },
    },
  });
}
