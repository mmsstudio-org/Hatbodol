// HatBadal — public new-books catalogue.
// GET /api/new-books?q=&section=&page= — public, 8 per page. The
// new_books flag gates it: while OFF the catalogue returns empty,
// so nothing leaks before the admin turns the module on. Reading
// search params keeps the route dynamic (never prerendered).

import db from "@/lib/db";
import { isModuleEnabled } from "@/lib/modules";
import { getPublicNewBooksCached } from "@/lib/public-data";

const PER_PAGE = 8;

export async function GET(request: Request) {
  const sp = new URL(request.url).searchParams;
  const q = sp.get("q") ?? undefined;
  const section = sp.get("section") ?? undefined;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  if (!(await isModuleEnabled("new_books"))) {
    return Response.json({ items: [], total: 0, page, perPage: PER_PAGE, totalPages: 0 });
  }
  if (!q) {
    return Response.json(
      await getPublicNewBooksCached(section ?? "", page, PER_PAGE),
    );
  }
  const where: Record<string, unknown> = {};
  if (section && section !== "all") where.section = { key: section };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { author: { contains: q, mode: "insensitive" } },
      { publisher: { contains: q, mode: "insensitive" } },
    ];
  }
  const [items, total] = await Promise.all([
    db.newBook.findMany({
      where,
      include: { section: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    db.newBook.count({ where }),
  ]);
  return Response.json({
    items: (
      items as {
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
      }[]
    ).map((b) => ({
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
    })),
    total,
    page,
    perPage: PER_PAGE,
    totalPages: Math.ceil(total / PER_PAGE),
  });
}
