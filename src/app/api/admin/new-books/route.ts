// HatBodol — admin new-books inventory.
// GET /api/admin/new-books — Admin / Super Admin. Full inventory,
// newest first (no flag gate: admins prepare stock before launch).
// POST — create one book. sectionKey is a Category key.

import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";

function err(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function toApi(b: {
  id: string;
  title: string;
  author: string;
  publisher: string;
  price: number;
  mrp: number;
  stock: number;
  status: string;
  coverIndex: number;
  createdAt: Date;
  section: { key: string; labelBn: string; labelEn: string };
}) {
  return {
    id: b.id,
    title: b.title,
    author: b.author,
    publisher: b.publisher,
    price: b.price,
    mrp: b.mrp,
    stock: b.stock,
    status: b.status,
    coverIndex: b.coverIndex,
    sectionKey: b.section.key,
    sectionBn: b.section.labelBn,
    sectionEn: b.section.labelEn,
    createdAt: b.createdAt.toISOString(),
  };
}

export async function GET() {
  const gate = await adminSession({ permission: "admin.new_books" });
  if (!gate.ok) return gate.response;
  const items = await db.newBook.findMany({
    include: { section: true },
    orderBy: { createdAt: "desc" },
  });
  return Response.json({
    items: (items as never[]).map((b) => toApi(b as never)),
  });
}

export async function POST(request: Request) {
  const gate = await adminSession({ permission: "admin.new_books" });
  if (!gate.ok) return gate.response;
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return err("Invalid JSON", 400);
  }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const author = typeof body.author === "string" ? body.author.trim() : "";
  const publisher =
    typeof body.publisher === "string" ? body.publisher.trim() : "";
  const sectionKey =
    typeof body.sectionKey === "string" ? body.sectionKey : "";
  const price = Number(body.price);
  const mrp = Number(body.mrp);
  const stock = Number(body.stock ?? 0);
  const status =
    typeof body.status === "string" && body.status.trim()
      ? body.status.trim()
      : "in-stock";
  const coverIndex = Number(body.coverIndex ?? 0);
  if (!title) return err("Title is required", 400);
  if (!author) return err("Author is required", 400);
  if (!publisher) return err("Publisher is required", 400);
  if (!sectionKey) return err("Section is required", 400);
  if (!Number.isFinite(price) || price < 0) return err("Invalid price", 400);
  if (!Number.isFinite(mrp) || mrp < 0) return err("Invalid MRP", 400);
  if (!Number.isFinite(stock) || stock < 0) {
    return err("Invalid stock", 400);
  }
  const section = await db.category.findUnique({ where: { key: sectionKey } });
  if (!section) return err("Unknown section", 400);
  const created = await db.newBook.create({
    data: {
      title,
      author,
      publisher,
      sectionId: (section as { id: string }).id,
      price,
      mrp,
      stock,
      status,
      coverIndex: Number.isFinite(coverIndex) ? coverIndex : 0,
    },
    include: { section: true },
  });
  await db.auditLog.create({
    data: {
      actorId: gate.session.user.id,
      action: "new_book.create",
      entityType: "NewBook",
      entityId: (created as { id: string }).id,
      details: { title },
    },
  });
  return Response.json({ ok: true, book: toApi(created as never) }, { status: 201 });
}
