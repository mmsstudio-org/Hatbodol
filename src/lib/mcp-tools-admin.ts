// HatBadal — MCP admin read/manage tools: users (read only, no
// role change or ban), reports, donations (read only), modules
// and categories. Same queries and side effects as the admin
// panel APIs.

// Split into modules under ./mcp-tools-admin/; this file keeps
// the public entry point so existing imports keep working.

import type { GatedTool, McpCtx } from "@/lib/mcp-toolkit";
import { registerUserTools } from "./mcp-tools-admin/users";
import { registerReportTools } from "./mcp-tools-admin/reports";
import { registerDonationTools } from "./mcp-tools-admin/donations";
import { registerModuleTools } from "./mcp-tools-admin/modules";
import { registerCategoryTools } from "./mcp-tools-admin/categories";

export function registerAdminTools(tool: GatedTool, ctx: McpCtx): void {
  registerUserTools(tool, ctx);
  registerReportTools(tool, ctx);
  registerDonationTools(tool, ctx);
  registerModuleTools(tool, ctx);
  registerCategoryTools(tool, ctx);
}
