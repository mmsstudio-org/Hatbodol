// Fee packages CRUD (create + list). Table-backed, admin only.
import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { auditTutor, ensureTutorPackages, getTutorPackages } from "@/lib/tutors";

export async function GET() {
  const gate = await adminSession({ permission: "admin.tutors" });
  if (!gate.ok) return gate.response;
  return Response.json({ items: await getTutorPackages(true) });
}

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "admin.tutors" });
  if (!gate.ok) return gate.response;
  await ensureTutorPackages();
  const body = (await request.json().catch(() => ({}))) as {
    nameBn?: string;
    nameEn?: string;
    days?: number;
    price?: number;
    isActive?: boolean;
    sortOrder?: number;
  };
  const nameBn = (body.nameBn ?? "").trim();
  const nameEn = (body.nameEn ?? "").trim();
  const days = Math.round(Number(body.days) || 0);
  const price = Math.round(Number(body.price) || 0);
  if (!nameBn || !nameEn || days < 1 || days > 3650 || price < 0)
    return Response.json(
      { error: "Name (BN and EN), valid days and price are required" },
      { status: 400 },
    );
  const count = await db.tutorFeePackage.count();
  const created = await db.tutorFeePackage.create({
    data: {
      nameBn,
      nameEn,
      days,
      price,
      isActive: body.isActive !== false,
      sortOrder: Math.round(Number(body.sortOrder)) || count + 1,
    },
    select: { id: true },
  });
  await auditTutor(gate.session.user.id, "tutor_package.create", "TutorFeePackage", (created as { id: string }).id, { days, price });
  return Response.json({ ok: true, id: (created as { id: string }).id });
}
