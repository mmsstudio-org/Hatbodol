// HatBodol — MCP listing manage tools.

import { z } from "zod";
import db from "@/lib/db";
import { deleteListingWithImages } from "@/lib/cleanup";
import { loadListing } from "./shared";
import {
  auditMcp,
  err,
  runTool,
  text,
  type GatedTool,
  type McpCtx,
} from "@/lib/mcp-toolkit";

export function registerListingManageTools(tool: GatedTool, ctx: McpCtx): void {
  tool("listings.manage")(
    "listing_hide",
    "Hide a listing by id or slug: status becomes HIDDEN and it leaves the public feed. Reversible with listing_reactivate. Optional reason is audit-logged.",
    {
      idOrSlug: z.string(),
      reason: z.string().max(500).optional(),
    },
    async ({ idOrSlug, reason }) =>
      runTool(async () => {
        const row = await loadListing(idOrSlug);
        if (!row) return err(`No listing '${idOrSlug}'`);
        await db.listing.update({
          where: { id: row.id },
          data: { status: "HIDDEN" },
        });
        await auditMcp(ctx.keyName, "listing.hide", "Listing", row.id, {
          reason: reason?.trim() || null,
          fromStatus: row.status,
        });
        return text({ ok: true, id: row.id, slug: row.slug, status: "HIDDEN" });
      }),
  );

  tool("listings.manage")(
    "listing_reactivate",
    "Reactivate a HIDDEN listing by id or slug: status becomes ACTIVE and it is published again. Only hidden listings can be reactivated this way.",
    { idOrSlug: z.string() },
    async ({ idOrSlug }) =>
      runTool(async () => {
        const row = await loadListing(idOrSlug);
        if (!row) return err(`No listing '${idOrSlug}'`);
        if (row.status !== "HIDDEN") {
          return err(`Listing is ${row.status}; only a HIDDEN listing can be reactivated.`);
        }
        await db.listing.update({
          where: { id: row.id },
          data: { status: "ACTIVE", publishedAt: new Date() },
        });
        await auditMcp(ctx.keyName, "listing.unhide", "Listing", row.id, {});
        return text({ ok: true, id: row.id, slug: row.slug, status: "ACTIVE" });
      }),
  );

  tool("listings.delete")(
    "listing_delete",
    "Permanently delete a listing by id or slug through the shared delete service: the listing row and every uploaded image file are removed from their original storage providers. This cannot be undone. Optional reason is audit-logged.",
    {
      idOrSlug: z.string(),
      reason: z.string().max(500).optional(),
    },
    async ({ idOrSlug, reason }) =>
      runTool(async () => {
        const row = await loadListing(idOrSlug);
        if (!row) return err(`No listing '${idOrSlug}'`);
        const result = await deleteListingWithImages(
          row.id,
          null,
          reason?.trim() || null,
          { mcpKey: ctx.keyName, title: row.title, slug: row.slug },
        );
        return text({ ok: true, id: row.id, slug: row.slug, status: "DELETED", ...result });
      }),
  );
}
