// HatBodol — MCP admin read/manage tools: users (read only, no
// role change or ban), reports, donations (read only), modules
// and categories. Same queries and side effects as the admin
// panel APIs.

import { z } from "zod";
import { effectiveDisplayName } from "@/lib/display-name";
import db from "@/lib/db";
import { notifyUser } from "@/lib/push";
import { slugify } from "@/lib/location-admin";
import {
  auditMcp,
  err,
  iso,
  pageArgs,
  paged,
  runTool,
  text,
  type GatedTool,
  type McpCtx,
} from "@/lib/mcp-toolkit";

interface UserRow {
  id: string;
  name: string | null;
  firstName: string | null;
  image: string | null;
  email: string | null;
  phone: string | null;
  phoneVerifiedAt: Date | null;
  role: string;
  confirmedDeals: number;
  supporter: boolean;
  suspended: boolean;
  suspendedReason: string | null;
  createdAt: Date;
  area: { nameBn: string; nameEn: string; slug: string } | null;
  _count: { listings: number; proposals: number; favorites: number };
}

const userSelect = {
  id: true,
  name: true,
  firstName: true, displayName: true,
  image: true,
  email: true,
  phone: true,
  phoneVerifiedAt: true,
  role: true,
  confirmedDeals: true,
  supporter: true,
  suspended: true,
  suspendedReason: true,
  createdAt: true,
  area: { select: { nameBn: true, nameEn: true, slug: true } },
  _count: { select: { listings: true, proposals: true, favorites: true } },
};

function toUser(u: UserRow) {
  return {
    id: u.id,
    name: effectiveDisplayName(u) || "",
    image: u.image,
    email: u.email,
    phone: u.phone,
    phoneVerified: Boolean(u.phoneVerifiedAt),
    role: u.role,
    confirmedDeals: u.confirmedDeals,
    supporter: u.supporter,
    suspended: u.suspended,
    suspendedReason: u.suspendedReason,
    areaSlug: u.area?.slug ?? null,
    areaBn: u.area?.nameBn ?? null,
    areaEn: u.area?.nameEn ?? null,
    listingsCount: u._count.listings,
    proposalsCount: u._count.proposals,
    favoritesCount: u._count.favorites,
    createdAt: iso(u.createdAt),
  };
}

export function registerAdminTools(tool: GatedTool, ctx: McpCtx): void {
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

  tool("reports.read")(
    "reports_list",
    "List user reports, urgent first then newest, paginated. status: OPEN, ACTION_TAKEN, DISMISSED, ESCALATED, resolved (action taken or dismissed) or all (default all). priority filters URGENT or NORMAL.",
    {
      status: z
        .enum(["OPEN", "ACTION_TAKEN", "DISMISSED", "ESCALATED", "resolved", "all"])
        .optional()
        .default("all"),
      priority: z.enum(["URGENT", "NORMAL"]).optional(),
      ...pageArgs,
    },
    async ({ status, priority, page, perPage }) =>
      runTool(async () => {
        const where: Record<string, unknown> = {};
        if (status === "resolved") {
          where.status = { in: ["ACTION_TAKEN", "DISMISSED"] };
        } else if (status !== "all") {
          where.status = status;
        }
        if (priority) where.priority = priority;
        const [items, total, openCount] = await Promise.all([
          db.report.findMany({
            where,
            include: {
              reporter: {
                select: { id: true, firstName: true, displayName: true, name: true, email: true },
              },
              listing: { select: { id: true, slug: true, title: true, status: true } },
              targetUser: {
                select: { id: true, firstName: true, displayName: true, name: true, email: true, phone: true },
              },
              resolvedBy: { select: { firstName: true, displayName: true, name: true } },
            },
            orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
            skip: (page - 1) * perPage,
            take: perPage,
          }),
          db.report.count({ where }),
          db.report.count({ where: { status: "OPEN" } }),
        ]);
        const rows = items as {
          id: string;
          reason: string;
          details: string | null;
          priority: string;
          status: string;
          actionTaken: string | null;
          createdAt: Date;
          resolvedAt: Date | null;
          reporter: { id: string; firstName: string | null; name: string | null; email: string | null };
          listing: { id: string; slug: string; title: string; status: string } | null;
          targetUser: { id: string; firstName: string | null; name: string | null; email: string | null; phone: string | null } | null;
          resolvedBy: { firstName: string | null; name: string | null } | null;
        }[];
        return text({
          ...paged(
            rows.map((r) => ({
              id: r.id,
              reason: r.reason,
              details: r.details,
              priority: r.priority,
              status: r.status,
              actionTaken: r.actionTaken,
              createdAt: iso(r.createdAt),
              resolvedAt: iso(r.resolvedAt),
              reporterId: r.reporter.id,
              reporterName:
                effectiveDisplayName(r.reporter) || r.reporter.email,
              listingId: r.listing?.id ?? null,
              listingSlug: r.listing?.slug ?? null,
              listingTitle: r.listing?.title ?? null,
              listingStatus: r.listing?.status ?? null,
              targetUserId: r.targetUser?.id ?? null,
              targetUserName:
                effectiveDisplayName(r.targetUser ?? {}) ||
                r.targetUser?.email ||
                null,
              targetUserPhone: r.targetUser?.phone ?? null,
              resolvedByName:
                effectiveDisplayName(r.resolvedBy ?? {}) || null,
            })),
            total,
            page,
            perPage,
          ),
          openCount,
        });
      }),
  );

  tool("reports.manage")(
    "report_resolve",
    "Resolve a report by id: status ACTION_TAKEN or DISMISSED closes it and notifies the reporter with the optional actionTaken note; ESCALATED keeps it open at higher attention. Same side effects as the admin reports panel.",
    {
      id: z.string(),
      status: z.enum(["ACTION_TAKEN", "DISMISSED", "ESCALATED"]),
      actionTaken: z.string().max(500).optional(),
    },
    async ({ id, status, actionTaken }) =>
      runTool(async () => {
        const report = (await db.report.findUnique({
          where: { id },
          select: { id: true, reporterId: true, listingId: true },
        })) as { id: string; reporterId: string; listingId: string | null } | null;
        if (!report) return err(`No report '${id}'`);
        const note = actionTaken?.trim() || null;
        const resolved = status !== "ESCALATED";
        await db.report.update({
          where: { id },
          data: {
            status: status as never,
            actionTaken: note,
            resolvedAt: resolved ? new Date() : null,
            resolvedById: null,
          },
        });
        if (resolved) {
          await notifyUser({
            userId: report.reporterId,
            type: "REPORT_UPDATE",
            titleBn: "আপনার রিপোর্টের ব্যবস্থা নেওয়া হয়েছে",
            titleEn: "Action was taken on your report",
            bodyBn: note,
            bodyEn: note,
            listingId: report.listingId,
          }).catch(() => undefined);
        }
        await auditMcp(ctx.keyName, "report.resolve", "Report", id, {
          status,
          actionTaken: note,
        });
        return text({ ok: true, id, status });
      }),
  );

  tool("donations.read")(
    "donations_list",
    "List donation records, newest first, paginated, with verified totals for the last 7 and 30 days (count and amount). search matches donor name and TrxID; status filters PENDING, VERIFIED or REJECTED. Read only.",
    {
      search: z.string().optional(),
      status: z.enum(["PENDING", "VERIFIED", "REJECTED"]).optional(),
      ...pageArgs,
    },
    async ({ search, status, page, perPage }) =>
      runTool(async () => {
        const where: Record<string, unknown> = {};
        if (status) where.status = status;
        const q = search?.trim();
        if (q) {
          where.OR = [
            { senderName: { contains: q, mode: "insensitive" } },
            { trxId: { contains: q, mode: "insensitive" } },
          ];
        }
        const now = Date.now();
        const verifiedSince = (days: number) => ({
          status: "VERIFIED" as const,
          createdAt: { gte: new Date(now - days * 24 * 60 * 60 * 1000) },
        });
        const [items, total, last7, last30] = await Promise.all([
          db.donation.findMany({
            where,
            include: {
              donor: { select: { id: true, firstName: true, displayName: true, name: true, email: true } },
            },
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * perPage,
            take: perPage,
          }),
          db.donation.count({ where }),
          db.donation.aggregate({
            where: verifiedSince(7),
            _count: { _all: true },
            _sum: { amount: true },
          }),
          db.donation.aggregate({
            where: verifiedSince(30),
            _count: { _all: true },
            _sum: { amount: true },
          }),
        ]);
        const rows = items as {
          id: string;
          senderName: string | null;
          amount: number | null;
          trxId: string;
          shareName: boolean;
          status: string;
          verifiedAt: Date | null;
          createdAt: Date;
          donor: { id: string; firstName: string | null; name: string | null; email: string | null } | null;
        }[];
        return text({
          ...paged(
            rows.map((d) => ({
              id: d.id,
              senderName: d.senderName,
              amount: d.amount,
              trxId: d.trxId,
              shareName: d.shareName,
              status: d.status,
              verifiedAt: iso(d.verifiedAt),
              createdAt: iso(d.createdAt),
              donorId: d.donor?.id ?? null,
              donorName:
                effectiveDisplayName(d.donor ?? {}) || d.donor?.email || null,
              donorEmail: d.donor?.email ?? null,
            })),
            total,
            page,
            perPage,
          ),
          summary: {
            last7: { count: last7._count._all, amount: last7._sum.amount ?? 0 },
            last30: { count: last30._count._all, amount: last30._sum.amount ?? 0 },
          },
        });
      }),
  );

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
            skip: (page - 1) * perPage,
            take: perPage,
          }),
          db.moduleFlag.count(),
        ]);
        const items = (
          rows as {
            key: string;
            labelBn: string;
            labelEn: string;
            isEnabled: boolean;
            isLocked: boolean;
            scope: string;
            enableWhenActiveUsers: number | null;
            _count: { areas: number };
          }[]
        ).map((r) => ({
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
