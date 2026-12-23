// HatBadal: sitemap.xml.
// Static public pages, the list page of every enabled module,
// published blog posts, the gallery page and ACTIVE listings
// (newest first, capped). Gallery items have no detail routes, so
// only /gallery itself is listed. A database failure never breaks
// the sitemap: the static entries are always served and the
// dynamic sections are added only when their query succeeds.

import { connection } from "next/server";
import db from "@/lib/db";
import { MODULE_META } from "@/lib/modules";
import { textResponse } from "@/lib/seo";
import { getCanonicalBaseUrl } from "@/lib/seo-server";

const MAX_LISTINGS = 5000;
const MAX_BLOG_POSTS = 1000;

interface SitemapEntry {
  path: string;
  lastModified?: Date;
  changeFrequency: string;
  priority: string;
}

const STATIC_ENTRIES: SitemapEntry[] = [
  { path: "/", changeFrequency: "daily", priority: "1.0" },
  { path: "/listings", changeFrequency: "daily", priority: "0.9" },
  { path: "/blog", changeFrequency: "weekly", priority: "0.8" },
  { path: "/gallery", changeFrequency: "weekly", priority: "0.7" },
  { path: "/about", changeFrequency: "monthly", priority: "0.6" },
  { path: "/contact", changeFrequency: "monthly", priority: "0.6" },
  { path: "/safety", changeFrequency: "monthly", priority: "0.6" },
  { path: "/support", changeFrequency: "monthly", priority: "0.6" },
  { path: "/privacy", changeFrequency: "yearly", priority: "0.3" },
  { path: "/terms", changeFrequency: "yearly", priority: "0.3" },
  { path: "/delete-account", changeFrequency: "yearly", priority: "0.3" },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function moduleAndListingEntries(): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [];
  // Enabled modules only. Books is always on and its list page is
  // /listings, already in the static entries.
  const flags = await db.moduleFlag.findMany({
    select: { key: true, isEnabled: true },
  });
  const enabledKeys = new Set<string>(["books"]);
  for (const flag of flags as { key: string; isEnabled: boolean }[]) {
    if (flag.isEnabled) enabledKeys.add(flag.key);
  }
  for (const meta of MODULE_META) {
    if (meta.key === "books") continue;
    if (!enabledKeys.has(meta.key)) continue;
    entries.push({
      path: meta.route,
      changeFrequency: "daily",
      priority: "0.8",
    });
  }
  if (enabledKeys.has("tutors")) {
    entries.push(
      { path: "/tutors", changeFrequency: "daily", priority: "0.8" },
      { path: "/tutors/wanted", changeFrequency: "daily", priority: "0.7" },
    );
    const tutors = await db.tutorProfile.findMany({
      where: { status: "ACTIVE", isPublic: true, expiresAt: { gt: new Date() } },
      select: { id: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 1000,
    });
    for (const tutor of tutors as { id: string; updatedAt: Date }[]) {
      entries.push({
        path: `/tutors/${tutor.id}`,
        lastModified: tutor.updatedAt,
        changeFrequency: "weekly",
        priority: "0.6",
      });
    }
    const wanted = await db.guardianRequest.findMany({
      where: { status: "APPROVED" },
      select: { id: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 1000,
    });
    for (const post of wanted as { id: string; updatedAt: Date }[]) {
      entries.push({
        path: `/tutors/wanted/${post.id}`,
        lastModified: post.updatedAt,
        changeFrequency: "weekly",
        priority: "0.5",
      });
    }
  }
  const enabledEnums = MODULE_META.filter((m) =>
    enabledKeys.has(m.key),
  ).map((m) => m.enumValue);
  const listings = await db.listing.findMany({
    where: {
      status: "ACTIVE",
      module: { in: enabledEnums as never[] },
    },
    select: { slug: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: MAX_LISTINGS,
  });
  for (const listing of listings as { slug: string; updatedAt: Date }[]) {
    entries.push({
      path: `/listing/${listing.slug}`,
      lastModified: listing.updatedAt,
      changeFrequency: "weekly",
      priority: "0.7",
    });
  }
  return entries;
}

async function blogEntries(): Promise<SitemapEntry[]> {
  const posts = await db.blogPost.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true, updatedAt: true, publishedAt: true },
    orderBy: { publishedAt: "desc" },
    take: MAX_BLOG_POSTS,
  });
  return (
    posts as { slug: string; updatedAt: Date; publishedAt: Date | null }[]
  ).map((post) => ({
    path: `/blog/${post.slug}`,
    lastModified: post.updatedAt ?? post.publishedAt ?? undefined,
    changeFrequency: "monthly",
    priority: "0.6",
  }));
}

export async function GET(request: Request) {
  await connection();
  const base = await getCanonicalBaseUrl(request);
  const entries: SitemapEntry[] = [...STATIC_ENTRIES];
  const [dynamic, blog] = await Promise.all([
    moduleAndListingEntries().catch(() => [] as SitemapEntry[]),
    blogEntries().catch(() => [] as SitemapEntry[]),
  ]);
  entries.push(...dynamic, ...blog);

  const seen = new Set<string>();
  const urls: string[] = [];
  for (const entry of entries) {
    const loc = `${base}${entry.path}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    const parts = [`    <loc>${escapeXml(loc)}</loc>`];
    if (entry.lastModified) {
      parts.push(
        `    <lastmod>${entry.lastModified.toISOString()}</lastmod>`,
      );
    }
    parts.push(`    <changefreq>${entry.changeFrequency}</changefreq>`);
    parts.push(`    <priority>${entry.priority}</priority>`);
    urls.push(`  <url>\n${parts.join("\n")}\n  </url>`);
  }
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
  return textResponse(
    body,
    "application/xml; charset=utf-8",
    "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
  );
}
