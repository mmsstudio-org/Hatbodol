// HatBadal — MCP admin categories tools.

import { z } from "zod";
import db from "@/lib/db";
import { slugify } from "@/lib/location-admin";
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

export function registerCategoryTools(tool: GatedTool, ctx: McpCtx): void {
  tool("categories.read")(
    "categories_list",
    "List all categories (enabled and disabled) in display order, paginated, with active book listing counts.",
    { ...pageArgs },
    async ({ page, perPage }) =>
      runTool(async () => {
        const [rows, total, counts] = await Promise.all([
          db.category.findMany({
            orderBy: [{ sortOrder: "asc" }, { labelEn: "asc" }],
            skip: (page - 1) * perPage,
            take: perPage,
          }),
          db.category.count(),
          db.listing.groupBy({
            by: ["categoryId"],
            where: { status: "ACTIVE", module: "BOOKS" },
            _count: { _all: true },
          }),
        ]);
        const byCategory = new Map(
          (counts as { categoryId: string; _count: { _all: number } }[]).map(
            (c) => [c.categoryId, c._count._all],
          ),
        );
        const items = (
          rows as {
            id: string;
            key: string;
            labelBn: string;
            labelEn: string;
            sortOrder: number;
            isEnabled: boolean;
          }[]
        ).map((r) => ({
          id: r.id,
          key: r.key,
          labelBn: r.labelBn,
          labelEn: r.labelEn,
          sortOrder: r.sortOrder,
          isEnabled: r.isEnabled,
          activeListings: byCategory.get(r.id) ?? 0,
        }));
        return text(paged(items, total, page, perPage));
      }),
  );

  tool("categories.write")(
    "category_create",
    "Create a category. labelBn and labelEn are required; key is auto-made from labelEn when omitted and must be unique. sortOrder defaults to the end, isEnabled defaults true.",
    {
      labelBn: z.string(),
      labelEn: z.string(),
      key: z.string().optional(),
      sortOrder: z.number().int().optional(),
      isEnabled: z.boolean().optional().default(true),
    },
    async ({ labelBn, labelEn, key, sortOrder, isEnabled }) =>
      runTool(async () => {
        const bn = labelBn.trim();
        const en = labelEn.trim();
        if (!bn || !en) return err("labelBn and labelEn are required");
        if (bn.length > 100 || en.length > 100) {
          return err("Labels are too long (max 100 characters)");
        }
        const rawKey = key?.trim() || en;
        if (!/[a-z0-9]/i.test(rawKey)) {
          return err("key is required when labelEn has no Latin letters or digits");
        }
        const finalKey = slugify(rawKey).replace(/-/g, "_");
        const existing = await db.category.findUnique({
          where: { key: finalKey },
          select: { id: true },
        });
        if (existing) return err(`Category key '${finalKey}' already exists`);
        let order = sortOrder;
        if (order === undefined) {
          const last = (await db.category.findFirst({
            orderBy: { sortOrder: "desc" },
            select: { sortOrder: true },
          })) as { sortOrder: number } | null;
          order = (last?.sortOrder ?? -1) + 1;
        }
        const created = (await db.category.create({
          data: {
            key: finalKey,
            labelBn: bn,
            labelEn: en,
            sortOrder: order,
            isEnabled,
          },
        })) as { id: string; key: string };
        await auditMcp(ctx.keyName, "category.create", "Category", created.id, {
          key: finalKey,
          labelBn: bn,
          labelEn: en,
        });
        return text({
          ok: true,
          category: {
            id: created.id,
            key: finalKey,
            labelBn: bn,
            labelEn: en,
            sortOrder: order,
            isEnabled,
          },
        });
      }),
  );

  tool("categories.write")(
    "category_update",
    "Edit a category by key or id: labels, sortOrder and isEnabled. The key itself never changes, so existing links keep working.",
    {
      keyOrId: z.string(),
      labelBn: z.string().optional(),
      labelEn: z.string().optional(),
      sortOrder: z.number().int().optional(),
      isEnabled: z.boolean().optional(),
    },
    async ({ keyOrId, labelBn, labelEn, sortOrder, isEnabled }) =>
      runTool(async () => {
        const byKey = (await db.category.findUnique({
          where: { key: keyOrId },
        })) as { id: string; key: string } | null;
        const row =
          byKey ??
          ((await db.category.findUnique({
            where: { id: keyOrId },
          })) as { id: string; key: string } | null);
        if (!row) return err(`No category '${keyOrId}'`);
        const data: Record<string, unknown> = {};
        if (labelBn !== undefined) {
          if (!labelBn.trim()) return err("labelBn cannot be empty");
          if (labelBn.trim().length > 100) return err("labelBn is too long (max 100)");
          data.labelBn = labelBn.trim();
        }
        if (labelEn !== undefined) {
          if (!labelEn.trim()) return err("labelEn cannot be empty");
          if (labelEn.trim().length > 100) return err("labelEn is too long (max 100)");
          data.labelEn = labelEn.trim();
        }
        if (sortOrder !== undefined) data.sortOrder = sortOrder;
        if (isEnabled !== undefined) data.isEnabled = isEnabled;
        if (Object.keys(data).length === 0) return err("Nothing to update");
        const updated = (await db.category.update({
          where: { id: row.id },
          data,
        })) as {
          id: string;
          key: string;
          labelBn: string;
          labelEn: string;
          sortOrder: number;
          isEnabled: boolean;
        };
        await auditMcp(ctx.keyName, "category.update", "Category", row.id, {
          key: row.key,
          fields: Object.keys(data),
        });
        return text({ ok: true, category: updated });
      }),
  );
}
