// Admin tutors: pending verification queue, all tutors,
// guardian review queue, tutor reports, packages, counts.
// GET /api/admin/tutors?tab=pending|all|guardian|reports&q=&status=&page=
import { adminSession, pageParams } from "@/lib/admin-guard";
import db from "@/lib/db";
import { effectiveDisplayName } from "@/lib/display-name";
import { getTutorPackages, tutorDto, guardianDto } from "@/lib/tutors";

export async function GET(request: Request) {
  const gate = await adminSession({ permission: "admin.tutors" });
  if (!gate.ok) return gate.response;
  const { searchParams } = new URL(request.url);
  const { page, perPage } = pageParams(request, 20);
  const tab = searchParams.get("tab") ?? "pending";
  const q = (searchParams.get("q") ?? "").trim();
  const status = (searchParams.get("status") ?? "").trim().toUpperCase();

  const [pendingCount, guardianCount, reportCount, packages] =
    await Promise.all([
      db.tutorProfile.count({
        where: { verificationSubmittedAt: { not: null }, verified: false },
      }),
      db.guardianRequest.count({ where: { status: "REVIEW" } }),
      db.report.count({
        where: { tutorProfileId: { not: null }, status: "OPEN" },
      }),
      getTutorPackages(true),
    ]);
  const counts = { pending: pendingCount, guardian: guardianCount, reports: reportCount };

  if (tab === "packages") {
    return Response.json({ items: packages, total: packages.length, totalPages: 1, counts });
  }
  if (tab === "guardian") {
    const where: Record<string, unknown> = {};
    if (status && status !== "ALL") where.status = status;
    else if (!status) where.status = "REVIEW";
    if (q) where.guardian = { OR: [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
    ]};
    const [rows, total] = await Promise.all([
      db.guardianRequest.findMany({
        where,
        include: {
          guardian: { select: { id: true, firstName: true, displayName: true, name: true, image: true, phone: true, email: true } },
          area: { select: { id: true, nameBn: true, nameEn: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      db.guardianRequest.count({ where }),
    ]);
    const items = (rows as unknown as Record<string, unknown>[]).map((r) => {
      const dto = guardianDto(r as never, true);
      const g = r.guardian as { email: string | null };
      return { ...dto, guardianEmail: g.email };
    });
    return Response.json({ items, total, totalPages: Math.max(1, Math.ceil(total / perPage)), counts });
  }
  if (tab === "reports") {
    const where: Record<string, unknown> = { tutorProfileId: { not: null } };
    if (status && status !== "ALL") where.status = status;
    else if (!status) where.status = "OPEN";
    const [rows, total] = await Promise.all([
      db.report.findMany({
        where,
        include: {
          reporter: { select: { id: true, firstName: true, displayName: true, name: true } },
          tutorProfile: {
            select: {
              id: true,
              status: true,
              reportCount: true,
              user: { select: { id: true, firstName: true, displayName: true, name: true, phone: true, email: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
      db.report.count({ where }),
    ]);
    const items = (rows as unknown as Record<string, unknown>[]).map((r) => ({
      id: r.id,
      reason: r.reason,
      details: r.details,
      status: r.status,
      createdAt: (r.createdAt as Date).toISOString(),
      reporterName: effectiveDisplayName(r.reporter as never),
      tutorProfileId: (r.tutorProfile as { id: string }).id,
      tutorStatus: (r.tutorProfile as { status: string }).status,
      tutorReportCount: (r.tutorProfile as { reportCount: number }).reportCount,
      tutorName: effectiveDisplayName((r.tutorProfile as { user: never }).user),
      tutorPhone: ((r.tutorProfile as { user: { phone: string | null } }).user.phone),
    }));
    return Response.json({ items, total, totalPages: Math.max(1, Math.ceil(total / perPage)), counts });
  }

  const where: Record<string, unknown> = {};
  if (tab === "pending") {
    where.verificationSubmittedAt = { not: null };
    where.verified = false;
  }
  if (status) where.status = status;
  if (q) where.user = { OR: [
    { name: { contains: q, mode: "insensitive" } },
    { email: { contains: q, mode: "insensitive" } },
    { phone: { contains: q } },
  ]};
  const [rows, total] = await Promise.all([
    db.tutorProfile.findMany({
      where,
      include: {
        user: { select: { id: true, firstName: true, displayName: true, name: true, image: true, phone: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.tutorProfile.count({ where }),
  ]);
  const areaIds = [...new Set((rows as { areaIds: string[] }[]).flatMap((r) => r.areaIds))];
  const areas = areaIds.length
    ? await db.addressNode.findMany({ where: { id: { in: areaIds } }, select: { id: true, nameBn: true, nameEn: true } })
    : [];
  const areaMap = new Map((areas as { id: string; nameBn: string; nameEn: string }[]).map((a) => [a.id, a]));
  const items = (rows as unknown as Record<string, unknown>[]).map((r) => {
    const dto = tutorDto(r as never, areaMap, true);
    return {
      ...dto,
      email: (r.user as { email: string | null }).email,
      userId: r.userId,
      hasDocument: Boolean(
        r.verificationDocCipher ||
          r.verificationDocDriveCipher ||
          r.verificationDoc2Cipher ||
          r.verificationDoc2DriveCipher,
      ),
      documentCount: [
        r.verificationDocCipher,
        r.verificationDocDriveCipher,
        r.verificationDoc2Cipher,
        r.verificationDoc2DriveCipher,
      ].filter(Boolean).length,
      verificationSubmittedAt: r.verificationSubmittedAt
        ? (r.verificationSubmittedAt as Date).toISOString()
        : null,
      daysLeft: r.expiresAt
        ? Math.max(0, Math.ceil(((r.expiresAt as Date).getTime() - Date.now()) / 86400000))
        : null,
      reportCount: r.reportCount,
      suspendedReason: r.suspendedReason,
      rejectReason: r.rejectReason,
    };
  });
  return Response.json({ items, total, totalPages: Math.max(1, Math.ceil(total / perPage)), counts });
}
