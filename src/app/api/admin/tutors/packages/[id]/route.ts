// Fee package update/delete. Grants referencing a deleted
// package keep their days (packageId SetNull).
import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { auditTutor } from "@/lib/tutors";

export async function PATCH(
  request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.tutors" });
  if (!gate.ok) return gate.response;
  const { id } = await props.params;
  const body = (await request.json().catch(() => ({}))) as {
    nameBn?: string;
    nameEn?: string;
    days?: number;
    price?: number;
    isActive?: boolean;
    sortOrder?: number;
  };
  const data: Record<string, unknown> = {};
  if (body.nameBn !== undefined) data.nameBn = body.nameBn.trim();
  if (body.nameEn !== undefined) data.nameEn = body.nameEn.trim();
  if (body.days !== undefined) {
    const days = Math.round(Number(body.days) || 0);
    if (days < 1 || days > 3650)
      return Response.json({ error: "Invalid days" }, { status: 400 });
    data.days = days;
  }
  if (body.price !== undefined) {
    const price = Math.round(Number(body.price) || 0);
    if (price < 0)
      return Response.json({ error: "Invalid price" }, { status: 400 });
    data.price = price;
  }
  if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
  if (body.sortOrder !== undefined)
    data.sortOrder = Math.round(Number(body.sortOrder) || 0);
  if (!Object.keys(data).length)
    return Response.json({ error: "Nothing to update" }, { status: 400 });
  try {
    await db.tutorFeePackage.update({ where: { id }, data });
  } catch {
    return Response.json({ error: "Package not found" }, { status: 404 });
  }
  await auditTutor(gate.session.user.id, "tutor_package.update", "TutorFeePackage", id, data);
  return Response.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.tutors" });
  if (!gate.ok) return gate.response;
  const { id } = await props.params;
  try {
    await db.tutorFeePackage.delete({ where: { id } });
  } catch {
    return Response.json({ error: "Package not found" }, { status: 404 });
  }
  await auditTutor(gate.session.user.id, "tutor_package.delete", "TutorFeePackage", id);
  return Response.json({ ok: true });
}
