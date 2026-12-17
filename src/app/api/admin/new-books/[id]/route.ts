// HatBadal — admin new-books item.
// PATCH /api/admin/new-books/[id] — edit price / MRP / stock /
//   status / section. DELETE — remove the book. Admin / Super Admin.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { requireTotpWindow } from "@/lib/totp";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.new_books" });
  if (!gate.ok) return gate.response;
  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  const data: Record<string, unknown> = {};
  if (typeof body.title === "string" && body.title.trim()) {
    data.title = body.title.trim();
  }
  if (typeof body.author === "string" && body.author.trim()) {
    data.author = body.author.trim();
  }
  if (typeof body.publisher === "string" && body.publisher.trim()) {
    data.publisher = body.publisher.trim();
  }
  if (typeof body.sectionKey === "string" && body.sectionKey) {
    const section = await db.category.findUnique({
      where: { key: body.sectionKey },
    });
    if (!section) return err("Unknown section", 400);
    data.sectionId = (section as { id: string }).id;
  }
  for (const key of ["price", "mrp", "stock", "coverIndex"]) {
    if (body[key] !== undefined) {
      const n = Number(body[key]);
      if (!Number.isFinite(n) || n < 0) return err(`Invalid ${key}`, 400);
      data[key] = n;
    }
  }
  if (typeof body.status === "string" && body.status.trim()) {
    data.status = body.status.trim();
  }
  if (Object.keys(data).length === 0) {
    return err("Nothing to change", 400);
  }
  try {
    const updated = await db.newBook.update({
      where: { id },
      data,
      include: { section: true },
    });
    await db.auditLog.create({
      data: {
        actorId: gate.session.user.id,
        action: "new_book.update",
        entityType: "NewBook",
        entityId: id,
        details: data as never,
      },
    });
    return Response.json({ ok: true, book: updated });
  } catch {
    return err("Book not found", 404);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.new_books" });
  if (!gate.ok) return gate.response;
  const totp = await requireTotpWindow(gate.session.user.id);
  if (!totp.ok) {
    return Response.json(
      { error: "TOTP verification required", needTwoFactor: true },
      { status: 403 },
    );
  }
  const { id } = await params;
  try {
    const removed = await db.newBook.delete({ where: { id } });
    await db.auditLog.create({
      data: {
        actorId: gate.session.user.id,
        action: "new_book.delete",
        entityType: "NewBook",
        entityId: id,
        details: { title: (removed as { title: string }).title },
      },
    });
    return Response.json({ ok: true });
  } catch {
    return err("Book not found", 404);
  }
}
