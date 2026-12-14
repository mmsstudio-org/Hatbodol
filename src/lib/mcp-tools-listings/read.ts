// HatBodol — MCP listing read tools.

import { z } from "zod";
import db from "@/lib/db";
import { MODULE_META } from "@/lib/modules";
import {
  STATUSES, areaChain, listingInclude, loadListing,
  toListing, type ListingRow,
} from "./shared";
import {
  err,
  pageArgs,
  paged,
  runTool,
  text,
  type GatedTool,
  type McpCtx,
} from "@/lib/mcp-toolkit";

export function registerListingReadTools(tool: GatedTool, ctx: McpCtx): void {
  void ctx;
  tool("listings.read")(
    "listings_list",
    "List listings in any status, newest first, paginated (page, perPage, total). status: ACTIVE, REVIEW, RESERVED, SOLD, ASSUMED_SOLD, EXPIRED, HIDDEN, REJECTED or all (default all). search matches title, slug, id, author and seller name, email or phone. areaSlug or areaId filters by area, module accepts a module key (books, mess_seats, ...) or enum (BOOKS, MESS_SEATS, ...), categoryKey and sellerId also filter.",
    {
      status: z.enum([...STATUSES, "all"]).optional().default("all"),
      search: z.string().optional(),
      areaSlug: z.string().optional(),
      areaId: z.string().optional(),
      module: z.string().optional(),
      categoryKey: z.string().optional(),
      sellerId: z.string().optional(),
      ...pageArgs,
    },
    async ({ status, search, areaSlug, areaId, module, categoryKey, sellerId, page, perPage }) =>
      runTool(async () => {
        const where: Record<string, unknown> = {};
        if (status !== "all") where.status = status;
        if (sellerId) where.sellerId = sellerId;
        if (module) {
          const meta = MODULE_META.find(
            (m) => m.key === module || m.enumValue === module.toUpperCase(),
          );
          if (!meta) return err(`Unknown module '${module}'`);
          where.module = meta.enumValue;
        }
        if (categoryKey) where.category = { key: categoryKey };
        if (areaId) where.areaId = areaId;
        else if (areaSlug) where.area = { slug: areaSlug };
        const q = search?.trim();
        if (q) {
          where.OR = [
            { id: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { title: { contains: q, mode: "insensitive" } },
            { author: { contains: q, mode: "insensitive" } },
            { seller: { name: { contains: q, mode: "insensitive" } } },
            { seller: { firstName: { contains: q, mode: "insensitive" } } },
            { seller: { email: { contains: q, mode: "insensitive" } } },
            { seller: { phone: { contains: q } } },
          ];
        }
        const [items, total] = await Promise.all([
          db.listing.findMany({
            where,
            include: listingInclude,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * perPage,
            take: perPage,
          }),
          db.listing.count({ where }),
        ]);
        return text(
          paged(
            (items as ListingRow[]).map((r) => toListing(r)),
            total,
            page,
            perPage,
          ),
        );
      }),
  );

  tool("listings.read")(
    "listing_get",
    "Full detail of one listing by id or slug, any status: description, images, category, area chain up to division, seller contact (admin view), counts and dates.",
    { idOrSlug: z.string().describe("Listing id or slug") },
    async ({ idOrSlug }) =>
      runTool(async () => {
        const row = await loadListing(idOrSlug);
        if (!row) return err(`No listing '${idOrSlug}'`);
        return text({
          listing: toListing(row, true),
          areaChain: await areaChain(row.area),
        });
      }),
  );

  tool("listings.read")(
    "listings_stats",
    "Listing counts: total, by status, by module, and created today, last 7 days and last 30 days.",
    {},
    async () =>
      runTool(async () => {
        const now = Date.now();
        const day = 24 * 60 * 60 * 1000;
        const [byStatus, byModule, total, today, last7, last30] =
          await Promise.all([
            db.listing.groupBy({ by: ["status"], _count: { _all: true } }),
            db.listing.groupBy({ by: ["module"], _count: { _all: true } }),
            db.listing.count(),
            db.listing.count({
              where: { createdAt: { gte: new Date(now - day) } },
            }),
            db.listing.count({
              where: { createdAt: { gte: new Date(now - 7 * day) } },
            }),
            db.listing.count({
              where: { createdAt: { gte: new Date(now - 30 * day) } },
            }),
          ]);
        const statusCounts: Record<string, number> = {};
        for (const s of STATUSES) statusCounts[s] = 0;
        for (const r of byStatus as { status: string; _count: { _all: number } }[]) {
          statusCounts[r.status] = r._count._all;
        }
        const moduleCounts: Record<string, number> = {};
        for (const r of byModule as { module: string; _count: { _all: number } }[]) {
          moduleCounts[r.module] = r._count._all;
        }
        return text({
          total,
          byStatus: statusCounts,
          byModule: moduleCounts,
          createdLast24h: today,
          createdLast7d: last7,
          createdLast30d: last30,
        });
      }),
  );

}
