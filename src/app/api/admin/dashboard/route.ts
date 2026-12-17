// HatBadal — admin dashboard numbers.
// GET /api/admin/dashboard?range=7|30 — Admin / Super Admin only.
// Every number comes from a database query; nothing is invented.
// range picks the window for proposals / sales / donations.
// Donations report the verified count and total amount in range
// (admin only; amounts never leave admin APIs).

import { adminSession } from "@/lib/admin-guard";
import { effectiveDisplayName } from "@/lib/display-name";
import db from "@/lib/db";

const DAY_MS = 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  const gate = await adminSession({ permission: "admin.dashboard" });
  if (!gate.ok) return gate.response;
  const { searchParams } = new URL(request.url);
  const range = searchParams.get("range") === "30" ? 30 : 7;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(now.getTime() - range * DAY_MS);

  const [
    totalUsers,
    activeListings,
    pendingReview,
    openReports,
    proposalsToday,
    proposalsRange,
    salesRange,
    donationsRange,
    recent,
    salesRows,
    areaRows,
  ] = await Promise.all([
    db.user.count(),
    db.listing.count({ where: { status: "ACTIVE" } }),
    db.listing.count({ where: { status: "REVIEW" } }),
    db.report.count({ where: { status: "OPEN" } }),
    db.proposal.count({ where: { createdAt: { gte: todayStart } } }),
    db.proposal.count({ where: { createdAt: { gte: weekStart } } }),
    db.listing.count({
      where: { status: "SOLD", soldAt: { gte: weekStart } },
    }),
    db.donation.aggregate({
      where: { status: "VERIFIED", createdAt: { gte: weekStart } },
      _count: { _all: true },
      _sum: { amount: true },
    }),
    db.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        actor: { select: { firstName: true, displayName: true, name: true, email: true } },
      },
    }),
    db.listing.findMany({
      where: { status: "SOLD", soldAt: { gte: weekStart } },
      select: { soldAt: true },
    }),
    db.listing.groupBy({
      by: ["areaId"],
      where: { status: "ACTIVE" },
      _count: { _all: true },
      orderBy: { _count: { areaId: "desc" } },
      take: 5,
    }),
  ]);

  // Sales per day over the window, oldest first, for the bar chart.
  const salesByDay: { label: string; count: number }[] = [];
  for (let i = range - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * DAY_MS);
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dayEnd = new Date(dayStart.getTime() + DAY_MS);
    const count = (salesRows as { soldAt: Date | null }[]).filter(
      (r) => r.soldAt && r.soldAt >= dayStart && r.soldAt < dayEnd,
    ).length;
    salesByDay.push({
      label: d.toLocaleDateString("bn-BD", { weekday: "short" }),
      count,
    });
  }

  const areaIds = (areaRows as { areaId: string }[]).map((r) => r.areaId);
  const areaNames = areaIds.length
    ? await db.addressNode.findMany({
        where: { id: { in: areaIds } },
        select: { id: true, nameBn: true, nameEn: true },
      })
    : [];
  const topAreas = (areaRows as { areaId: string; _count: { _all: number } }[]).map(
    (r) => {
      const a = (areaNames as { id: string; nameBn: string; nameEn: string }[]).find(
        (n) => n.id === r.areaId,
      );
      return {
        areaId: r.areaId,
        nameBn: a?.nameBn ?? "",
        nameEn: a?.nameEn ?? "",
        count: r._count._all,
      };
    },
  );

  return Response.json({
    range,
    totals: {
      users: totalUsers,
      activeListings,
      pendingReview,
      openReports,
      proposalsToday,
      proposalsRange,
      salesRange,
      donationsRange: {
        count: donationsRange._count._all,
        amount: donationsRange._sum.amount ?? 0,
      },
    },
    salesByDay,
    topAreas,
    recentActivity: (recent as {
      id: string;
      action: string;
      entityType: string;
      entityId: string | null;
      createdAt: Date;
      actor: { firstName: string | null; name: string | null; email: string | null } | null;
    }[]).map((r) => ({
      id: r.id,
      action: r.action,
      entityType: r.entityType,
      entityId: r.entityId,
      createdAt: r.createdAt.toISOString(),
      actorName: effectiveDisplayName(r.actor ?? {}) || r.actor?.email || null,
    })),
  });
}
