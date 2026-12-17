// HatBadal — public blog list.
// GET /api/blog?q=&category=&page= — PUBLISHED only, newest first,
// 8 per page. Reading the request search params keeps the route
// dynamic (never prerendered).

import db from "@/lib/db";
import { toBlogCard, type BlogPostRow } from "@/lib/blog";
import { getPublicBlogListCached } from "@/lib/public-data";

const PER_PAGE = 8;

export async function GET(request: Request) {
  const sp = new URL(request.url).searchParams;
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);
  const q = (sp.get("q") ?? "").trim().slice(0, 100);
  const category = (sp.get("category") ?? "").trim().slice(0, 60);
  // Browsing is cached (docs/cache.md); a text search is a
  // one-off variant and reads the database directly.
  if (!q) {
    return Response.json(await getPublicBlogListCached(category, page, PER_PAGE));
  }
  const where: Record<string, unknown> = { status: "PUBLISHED" };
  if (category) where.category = category;
  if (q) {
    where.OR = [
      { titleBn: { contains: q, mode: "insensitive" } },
      { titleEn: { contains: q, mode: "insensitive" } },
      { excerpt: { contains: q, mode: "insensitive" } },
    ];
  }
  const [items, total, categories] = await Promise.all([
    db.blogPost.findMany({
      where,
      include: { author: { select: { name: true, firstName: true, displayName: true } } },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    db.blogPost.count({ where }),
    db.blogPost.groupBy({
      by: ["category"],
      where: { status: "PUBLISHED" },
      _count: { category: true },
      orderBy: { category: "asc" },
    }),
  ]);
  return Response.json({
    items: (items as BlogPostRow[]).map(toBlogCard),
    total,
    page,
    perPage: PER_PAGE,
    totalPages: Math.max(1, Math.ceil(total / PER_PAGE)),
    categories: (
      categories as { category: string; _count: { category: number } }[]
    ).map((c) => ({ category: c.category, count: c._count.category })),
  });
}
