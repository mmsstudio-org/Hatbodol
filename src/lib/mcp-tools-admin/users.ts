// HatBodol — MCP admin users tools.

import { z } from "zod";
import db from "@/lib/db";
import { toUser, userSelect, type UserRow } from "./shared";
import {
  err,
  pageArgs,
  paged,
  runTool,
  text,
  type GatedTool,
  type McpCtx,
} from "@/lib/mcp-toolkit";

export function registerUserTools(tool: GatedTool, ctx: McpCtx): void {
  void ctx;
  tool("users.read")(
    "users_list",
    "List users, newest first, paginated. search matches name, email and phone; role filters USER, ADMIN or SUPER_ADMIN; phone filters by phone number text; phoneVerified and suspended filter by those flags. Read only: there is no role change or ban tool.",
    {
      search: z.string().optional(),
      role: z.enum(["USER", "ADMIN", "SUPER_ADMIN"]).optional(),
      phone: z.string().optional(),
      phoneVerified: z.boolean().optional(),
      suspended: z.boolean().optional(),
      ...pageArgs,
    },
    async ({ search, role, phone, phoneVerified, suspended, page, perPage }) =>
      runTool(async () => {
        const where: Record<string, unknown> = {};
        const q = search?.trim();
        if (q) {
          where.OR = [
            { name: { contains: q, mode: "insensitive" } },
            { firstName: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
          ];
        }
        if (role) where.role = role;
        if (phone) where.phone = { contains: phone.trim() };
        if (phoneVerified !== undefined) {
          where.phoneVerifiedAt = phoneVerified ? { not: null } : null;
        }
        if (suspended !== undefined) where.suspended = suspended;
        const [items, total] = await Promise.all([
          db.user.findMany({
            where,
            select: userSelect,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * perPage,
            take: perPage,
          }),
          db.user.count({ where }),
        ]);
        return text(
          paged((items as UserRow[]).map(toUser), total, page, perPage),
        );
      }),
  );

  tool("users.read")(
    "user_get",
    "One user by id or email: profile, role, phone and verification, area, deal and listing counts, suspension state. Read only.",
    { idOrEmail: z.string() },
    async ({ idOrEmail }) =>
      runTool(async () => {
        const byId = (await db.user.findUnique({
          where: { id: idOrEmail },
          select: userSelect,
        })) as UserRow | null;
        const user =
          byId ??
          ((await db.user.findUnique({
            where: { email: idOrEmail },
            select: userSelect,
          })) as UserRow | null);
        if (!user) return err(`No user '${idOrEmail}'`);
        const [active, sold, reportsAgainst] = await Promise.all([
          db.listing.count({
            where: { sellerId: user.id, status: "ACTIVE" },
          }),
          db.listing.count({
            where: {
              sellerId: user.id,
              status: { in: ["SOLD", "ASSUMED_SOLD"] as never },
            },
          }),
          db.report.count({ where: { targetUserId: user.id } }),
        ]);
        return text({
          user: {
            ...toUser(user),
            activeListings: active,
            soldListings: sold,
            reportsAgainst,
          },
        });
      }),
  );

}
