// HatBodol — admin reports list.
// GET /api/admin/reports?status=open|resolved|all&page=1 — Admin /
//   Super Admin. status=open means OPEN only; resolved covers
//   ACTION_TAKEN and DISMISSED. Each row carries the reporter, the
//   reported listing (if any) and the reported user (if any).

import { adminSession, pageParams } from "@/lib/admin-guard";
import { effectiveDisplayName } from "@/lib/display-name";
import db from "@/lib/db";

export async function GET(request: Request) {
  const gate = await adminSession({ permission: "admin.reports" });
  if (!gate.ok) return gate.response;
  const { searchParams } = new URL(request.url);
  const { page, perPage } = pageParams(request, 10);
  const status = (searchParams.get("status") ?? "all").trim();
  const priority = (searchParams.get("priority") ?? "all").trim();
  const where: Record<string, unknown> = {};
  if (status === "open") where.status = "OPEN";
  else if (status === "resolved")
    where.status = { in: ["ACTION_TAKEN", "DISMISSED"] };
  else if (status === "all") void 0;
  else where.status = status;
  if (priority === "URGENT" || priority === "NORMAL") {
    where.priority = priority;
  }
  const [items, total, openCount] = await Promise.all([
    db.report.findMany({
      where,
      include: {
        reporter: {
          select: { id: true, firstName: true, displayName: true, name: true, email: true },
        },
        listing: {
          select: {
            id: true,
            slug: true,
            title: true,
            author: true,
            module: true,
            images: {
              orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }],
              take: 1,
              select: { url: true },
            },
          },
        },
        targetUser: {
          select: {
            id: true,
            firstName: true, displayName: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        resolvedBy: { select: { firstName: true, displayName: true, name: true } },
      },
      orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.report.count({ where }),
    db.report.count({ where: { status: "OPEN" } }),
  ]);
  return Response.json({
    items: (items as {
      id: string;
      reason: string;
      details: string | null;
      priority: string;
      status: string;
      actionTaken: string | null;
      createdAt: Date;
      resolvedAt: Date | null;
      reporter: { id: string; firstName: string | null; name: string | null; email: string | null } | null;
      contactName: string | null; contactEmail: string | null; contactPhone: string | null;
      listing: { id: string; slug: string; title: string; author: string | null; module: string; images: { url: string }[] } | null;
      targetUser: { id: string; firstName: string | null; name: string | null; email: string | null; phone: string | null } | null;
      resolvedBy: { firstName: string | null; name: string | null } | null;
    }[]).map((r) => ({
      id: r.id,
      reason: r.reason,
      details: r.details,
      priority: r.priority,
      status: r.status,
      actionTaken: r.actionTaken,
      createdAt: r.createdAt.toISOString(),
      resolvedAt: r.resolvedAt?.toISOString() ?? null,
      reporterName: r.reporter ? effectiveDisplayName(r.reporter) || r.reporter.email : r.contactName || r.contactEmail || r.contactPhone || "Guest",
      reporterId: r.reporter?.id ?? null,
      contactEmail: r.contactEmail, contactPhone: r.contactPhone,
      listingId: r.listing?.id ?? null,
      listingSlug: r.listing?.slug ?? null,
      listingTitle: r.listing?.title ?? null,
      listingAuthor: r.listing?.author ?? null,
      listingModule: r.listing?.module ?? null,
      listingCoverUrl: r.listing?.images[0]?.url ?? null,
      targetUserId: r.targetUser?.id ?? null,
      targetUserName:
        effectiveDisplayName(r.targetUser ?? {}) || r.targetUser?.email || null,
      targetUserPhone: r.targetUser?.phone ?? null,
      resolvedByName:
        effectiveDisplayName(r.resolvedBy ?? {}) || null,
    })),
    total,
    openCount,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  });
}
