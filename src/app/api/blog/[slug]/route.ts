// HatBodol — public blog article.
// GET /api/blog/[slug] — PUBLISHED only. Drafts never leak: a draft
// slug returns 404 here (admins preview through /api/admin/blog/[id]).

import db from "@/lib/db";
import { toBlogPost, type BlogPostRow } from "@/lib/blog";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const post = (await db.blogPost.findUnique({
    where: { slug },
    include: { author: { select: { name: true, firstName: true, displayName: true } } },
  })) as BlogPostRow | null;
  if (!post || post.status !== "PUBLISHED") {
    return Response.json({ error: "post not found" }, { status: 404 });
  }
  const related = (await db.blogPost.findMany({
    where: {
      status: "PUBLISHED",
      category: post.category,
      id: { not: post.id },
    },
    include: { author: { select: { name: true, firstName: true, displayName: true } } },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: 3,
  })) as BlogPostRow[];
  return Response.json({ item: toBlogPost(post, related) });
}
