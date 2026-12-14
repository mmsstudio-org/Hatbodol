// HatBodol — MCP listing tools.
// Read: listings_list, listing_get, listings_stats.
// Review: listing_approve, listing_reject, listing_bulk_approve
// (same side effects as the admin review panel: seller
// notification, Telegram review message update, Telegram channel
// post on approve). Manage: listing_hide, listing_reactivate.
// Delete: listing_delete through the shared delete service, so
// image files are removed from their original providers.

// Split into modules under ./mcp-tools-listings/; this file keeps
// the public entry point so existing imports keep working.

import type { GatedTool, McpCtx } from "@/lib/mcp-toolkit";
import { registerListingReadTools } from "./mcp-tools-listings/read";
import { registerListingReviewTools } from "./mcp-tools-listings/review";
import { registerListingManageTools } from "./mcp-tools-listings/manage";

export function registerListingTools(tool: GatedTool, ctx: McpCtx): void {
  registerListingReadTools(tool, ctx);
  registerListingReviewTools(tool, ctx);
  registerListingManageTools(tool, ctx);
}
