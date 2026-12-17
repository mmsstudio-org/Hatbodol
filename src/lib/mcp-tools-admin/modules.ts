// HatBadal — MCP admin modules tools.

import { z } from "zod";
import db from "@/lib/db";
import { sortByModuleOrder } from "@/lib/modules";
import {
  auditMcp,
  err,
  pageArgs,
  paged,
  runTool,
  text,
  type GatedTool,
  type McpCtx,
} from "@/lib/mcp-toolkit";

export function registerModuleTools(tool: GatedTool, ctx: McpCtx): void {
  tool("modules.read")(
    "modules_list",
    "List module flags with enabled state, lock state, area scope and selected area count, paginated.",
    { ...pageArgs },
    async ({ page, perPage }) =>
      runTool(async () => {
        const [rows, total] = await Promise.all([
          db.moduleFlag.findMany({
            orderBy: { key: "asc" },
            include: { _count: { select: { areas: true } } },
          }),
          db.moduleFlag.count(),
        ]);
        const items = sortByModuleOrder(
          rows as {
            key: string;
            labelBn: string;
            labelEn: string;
            isEnabled: boolean;
            isLocked: boolean;
            scope: string;
            enableWhenActiveUsers: number | null;
            _count: { areas: number };
          }[],
        )
          .slice((page - 1) * perPage, page * perPage)
          .map((r) => ({
          key: r.key,
          labelBn: r.labelBn,
          labelEn: r.labelEn,
          isEnabled: r.isEnabled,
          isLocked: r.isLocked,
          scope: r.scope,
          enableWhenActiveUsers: r.enableWhenActiveUsers,
          areaCount: r._count.areas,
        }));
        return text(paged(items, total, page, perPage));
      }),
  );

  tool("modules.manage")(
    "module_toggle",
    "Turn a module on or off by key (books, new_books, mess_seats, household_items, mess_leaving_bundle, giveaway, book_swap). Books is locked on and cannot be turned off. scope can also be set to ALL_AREAS or SELECTED_AREAS.",
    {
      key: z.string(),
      isEnabled: z.boolean(),
      scope: z.enum(["ALL_AREAS", "SELECTED_AREAS"]).optional(),
    },
    async ({ key, isEnabled, scope }) =>
      runTool(async () => {
        const row = (await db.moduleFlag.findUnique({
          where: { key },
          select: { key: true, isLocked: true },
        })) as { key: string; isLocked: boolean } | null;
        if (!row) return err(`No module '${key}'`);
        if (!isEnabled && (row.key === "books" || row.isLocked)) {
          return err("This module is locked on and cannot be turned off.");
        }
        const updated = (await db.moduleFlag.update({
          where: { key },
          data: { isEnabled, ...(scope ? { scope } : {}) },
        })) as { isEnabled: boolean; scope: string };
        await auditMcp(ctx.keyName, "module.toggle", "ModuleFlag", key, {
          isEnabled: updated.isEnabled,
          ...(scope ? { scope: updated.scope } : {}),
        });
        return text({
          ok: true,
          key,
          isEnabled: updated.isEnabled,
          scope: updated.scope,
        });
      }),
  );

}
