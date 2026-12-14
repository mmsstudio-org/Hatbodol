// HatBodol — MCP listing review tools.

import { z } from "zod";
import db from "@/lib/db";
import { decide, reviewSideEffects } from "./shared";
import {
  auditMcp,
  runTool,
  text,
  type GatedTool,
  type McpCtx,
} from "@/lib/mcp-toolkit";

export function registerListingReviewTools(tool: GatedTool, ctx: McpCtx): void {
  tool("listings.review")(
    "listing_approve",
    "Approve a listing in REVIEW by id or slug: it becomes ACTIVE and published now, the seller is notified, the Telegram review message is updated and the listing is posted to the Telegram channel when that is enabled. Same side effects as the admin review panel.",
    { idOrSlug: z.string() },
    async ({ idOrSlug }) => runTool(() => decide(ctx, idOrSlug, true, "")),
  );

  tool("listings.review")(
    "listing_reject",
    "Reject a listing in REVIEW by id or slug, with an optional reason saved as the review note and sent to the seller. The seller is notified and the Telegram review message is updated, same as the admin review panel. The seller can fix and resubmit.",
    {
      idOrSlug: z.string(),
      reason: z.string().max(500).optional().describe("Reason shown to the seller"),
    },
    async ({ idOrSlug, reason }) =>
      runTool(() => decide(ctx, idOrSlug, false, reason?.trim() ?? "")),
  );

  tool("listings.review")(
    "listing_bulk_approve",
    "Approve up to 50 listings in REVIEW at once by id. Ids that are not in REVIEW are skipped and reported. Each approved seller is notified, Telegram messages are updated and channel posts are made, same as admin bulk approve.",
    { ids: z.array(z.string()).min(1).max(50) },
    async ({ ids }) =>
      runTool(async () => {
        const pending = (await db.listing.findMany({
          where: { id: { in: ids }, status: "REVIEW" },
          select: { id: true, sellerId: true, title: true },
        })) as { id: string; sellerId: string; title: string }[];
        const result = await db.listing.updateMany({
          where: { id: { in: ids }, status: "REVIEW" },
          data: { status: "ACTIVE", publishedAt: new Date() },
        });
        await auditMcp(ctx.keyName, "listing.approve.bulk", "Listing", null, {
          ids,
          approved: result.count,
        });
        for (const row of pending) {
          await reviewSideEffects(row, true, "");
        }
        const approvedIds = new Set(pending.map((r) => r.id));
        return text({
          ok: true,
          approved: result.count,
          approvedIds: [...approvedIds],
          skippedIds: ids.filter((id) => !approvedIds.has(id)),
        });
      }),
  );

}
