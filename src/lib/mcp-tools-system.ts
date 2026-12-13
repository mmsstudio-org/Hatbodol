// HatBodol — MCP system tools: BASIC site settings (never
// secrets, never TECHNICAL), push broadcast to the all_users
// topic, dashboard stats and the audit log. Same validation and
// audit rules as the admin panel.

import { z } from "zod";
import { effectiveDisplayName } from "@/lib/display-name";
import db from "@/lib/db";
import { settingLimit } from "@/lib/field-limits";
import {
  MEETUP_POINTS_SETTING_KEY,
  validateMeetupPoints,
} from "@/lib/meetup-points";
import { pushConfiguredStatus, sendBroadcast } from "@/lib/push";
import { validateBroadcast } from "@/lib/push-shared";
import {
  DEFAULT_BASIC_SETTINGS,
  getAllSettings,
  purgeSettingsCache,
  setSettingValue,
} from "@/lib/site-settings";
import { isSocialKey, validateSocialUrl } from "@/lib/social-links";
import { revalidateSettings } from "@/lib/revalidate-public";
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

const BASIC_KEYS = Object.keys(DEFAULT_BASIC_SETTINGS);

function isSecretName(key: string): boolean {
  return (
    key.includes("token") ||
    key.includes("key") ||
    key.includes("password") ||
    key.includes("secret")
  );
}

/** Validate one BASIC setting value the same way the admin
 *  settings API does. Returns an error message or null. */
function validateBasicValue(key: string, value: unknown): string | null {
  if (!BASIC_KEYS.includes(key) || isSecretName(key)) {
    return `'${key}' is not a BASIC setting. Only BASIC settings are available through MCP, never credentials or TECHNICAL settings.`;
  }
  const fallback = DEFAULT_BASIC_SETTINGS[key];
  if (typeof value !== typeof fallback) {
    return `${key} must be a ${typeof fallback}`;
  }
  if (typeof value === "string") {
    const limit = settingLimit(key);
    if (limit !== null && value.length > limit) {
      return `${key} is too long (max ${limit} characters)`;
    }
    if (key === MEETUP_POINTS_SETTING_KEY) {
      return validateMeetupPoints(value);
    }
    if (isSocialKey(key)) return validateSocialUrl(value);
    if (key.startsWith("colour_") && value && !/^#[0-9a-fA-F]{6}$/.test(value.trim())) {
      return `${key} must be a hex colour like #1F5A44`;
    }
    if (
      key === "contact_email" &&
      value.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
    ) {
      return "contact_email must be a valid email address, or empty";
    }
    if (
      (key === "logo_url" || key === "favicon_url") &&
      value.trim() &&
      !/^https?:\/\//.test(value.trim()) &&
      !value.trim().startsWith("/")
    ) {
      return `${key} must be an http(s) URL or a site path like /logo.png`;
    }
  }
  return null;
}

export function registerSystemTools(tool: GatedTool, ctx: McpCtx): void {
  tool("settings.read")(
    "site_settings_get",
    "Read BASIC site settings only (titles, headlines, colours, logo and favicon URLs, social links, donation texts, meetup points). Credentials and TECHNICAL settings are never returned. Optional keys list limits the result; unknown or non-BASIC keys are reported, not returned.",
    { keys: z.array(z.string()).optional() },
    async ({ keys }) =>
      runTool(async () => {
        const all = await getAllSettings();
        const wanted = keys?.length ? keys : BASIC_KEYS;
        const settings: Record<string, unknown> = {};
        const rejected: string[] = [];
        for (const key of wanted) {
          const row = all[`BASIC:${key}`];
          if (!BASIC_KEYS.includes(key) || isSecretName(key) || row?.isSecret) {
            rejected.push(key);
            continue;
          }
          settings[key] = row ? row.value : DEFAULT_BASIC_SETTINGS[key];
        }
        return text({ segment: "BASIC", settings, rejectedKeys: rejected });
      }),
  );

  tool("settings.write")(
    "site_settings_update",
    "Update BASIC site settings only, validated the same way as the admin settings panel, audit-logged, with the settings cache purged. Give either key and value for one setting, or settings as an object of key to value for several. Credentials and TECHNICAL settings cannot be changed through MCP.",
    {
      key: z.string().optional(),
      value: z.unknown().optional(),
      settings: z.record(z.string(), z.unknown()).optional(),
    },
    async ({ key, value, settings }) =>
      runTool(async () => {
        const entries: [string, unknown][] = settings
          ? Object.entries(settings)
          : key
            ? [[key, value]]
            : [];
        if (entries.length === 0) {
          return err("Give key and value, or a settings object");
        }
        if (entries.length > 30) return err("At most 30 settings at once");
        // Validate everything before writing anything.
        for (const [k, v] of entries) {
          const problem = validateBasicValue(k, v);
          if (problem) return err(problem);
        }
        const updated: Record<string, unknown> = {};
        for (const [k, v] of entries) {
          await setSettingValue("BASIC", k, v, null, false);
          await auditMcp(ctx.keyName, "settings.update", "SiteSetting", `BASIC:${k}`, {
            secret: false,
          });
          updated[k] = v;
        }
        purgeSettingsCache();
        revalidateSettings();
        return text({ ok: true, segment: "BASIC", updated });
      }),
  );

  tool("push.broadcast")(
    "push_broadcast",
    "Send a push notification to every user device through the all_users topic. title up to 100 characters, body up to 300, optional link (site path or https URL). Audit-logged. Fails with a clear error when Firebase server push is not configured.",
    {
      title: z.string(),
      body: z.string(),
      link: z.string().optional(),
    },
    async ({ title, body, link }) =>
      runTool(async () => {
        const validated = validateBroadcast({ title, body, link });
        if ("error" in validated) return err(validated.error);
        const status = pushConfiguredStatus();
        if (!status.serverConfigured) {
          return err(
            "Firebase server push is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY, then restart.",
          );
        }
        const result = await sendBroadcast(validated.value);
        await auditMcp(ctx.keyName, "push.broadcast", "PushTopic", status.topic, {
          title: validated.value.title,
          link: validated.value.link,
          messageId: result.messageId ?? null,
        });
        return text({
          ok: true,
          messageId: result.messageId ?? null,
          deviceCount: result.deviceCount,
        });
      }),
  );

  tool("stats.read")(
    "dashboard_stats",
    "Dashboard numbers for the last 7 or 30 days (range, default 7): users, active listings, pending review, open reports, proposals, sales, verified donations, sales by day, top areas and recent audit activity. Same numbers as the admin dashboard.",
    { range: z.union([z.literal(7), z.literal(30)]).optional().default(7) },
    async ({ range }) =>
      runTool(async () => {
        const DAY_MS = 24 * 60 * 60 * 1000;
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const rangeStart = new Date(now.getTime() - range * DAY_MS);
        const [
          totalUsers,
          activeListings,
          pendingReview,
          openReports,
          proposalsToday,
          proposalsRange,
          salesRange,
          donationsRange,
          recent,
          salesRows,
          areaRows,
        ] = await Promise.all([
          db.user.count(),
          db.listing.count({ where: { status: "ACTIVE" } }),
          db.listing.count({ where: { status: "REVIEW" } }),
          db.report.count({ where: { status: "OPEN" } }),
          db.proposal.count({ where: { createdAt: { gte: todayStart } } }),
          db.proposal.count({ where: { createdAt: { gte: rangeStart } } }),
          db.listing.count({
            where: { status: "SOLD", soldAt: { gte: rangeStart } },
          }),
          db.donation.aggregate({
            where: { status: "VERIFIED", createdAt: { gte: rangeStart } },
            _count: { _all: true },
            _sum: { amount: true },
          }),
          db.auditLog.findMany({
            orderBy: { createdAt: "desc" },
            take: 10,
            include: {
              actor: { select: { firstName: true, displayName: true, name: true, email: true } },
            },
          }),
          db.listing.findMany({
            where: { status: "SOLD", soldAt: { gte: rangeStart } },
            select: { soldAt: true },
          }),
          db.listing.groupBy({
            by: ["areaId"],
            where: { status: "ACTIVE" },
            _count: { _all: true },
            orderBy: { _count: { areaId: "desc" } },
            take: 5,
          }),
        ]);
        const salesByDay: { date: string; count: number }[] = [];
        for (let i = range - 1; i >= 0; i--) {
          const d = new Date(now.getTime() - i * DAY_MS);
          const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
          const dayEnd = new Date(dayStart.getTime() + DAY_MS);
          const count = (salesRows as { soldAt: Date | null }[]).filter(
            (r) => r.soldAt && r.soldAt >= dayStart && r.soldAt < dayEnd,
          ).length;
          salesByDay.push({ date: dayStart.toISOString().slice(0, 10), count });
        }
        const areaIds = (areaRows as { areaId: string }[]).map((r) => r.areaId);
        const areaNames = areaIds.length
          ? await db.addressNode.findMany({
              where: { id: { in: areaIds } },
              select: { id: true, nameBn: true, nameEn: true },
            })
          : [];
        const topAreas = (
          areaRows as { areaId: string; _count: { _all: number } }[]
        ).map((r) => {
          const a = (
            areaNames as { id: string; nameBn: string; nameEn: string }[]
          ).find((n) => n.id === r.areaId);
          return {
            areaId: r.areaId,
            nameBn: a?.nameBn ?? "",
            nameEn: a?.nameEn ?? "",
            count: r._count._all,
          };
        });
        return text({
          range,
          totals: {
            users: totalUsers,
            activeListings,
            pendingReview,
            openReports,
            proposalsToday,
            proposalsRange,
            salesRange,
            donationsRange: {
              count: donationsRange._count._all,
              amount: donationsRange._sum.amount ?? 0,
            },
          },
          salesByDay,
          topAreas,
          recentActivity: (
            recent as {
              id: string;
              action: string;
              entityType: string;
              entityId: string | null;
              details: unknown;
              createdAt: Date;
              actor: { firstName: string | null; name: string | null; email: string | null } | null;
            }[]
          ).map((r) => ({
            id: r.id,
            action: r.action,
            entityType: r.entityType,
            entityId: r.entityId,
            details: r.details,
            createdAt: iso(r.createdAt),
            actorName:
              effectiveDisplayName(r.actor ?? {}) || r.actor?.email || null,
          })),
        });
      }),
  );

  tool("audit.read")(
    "audit_log_list",
    "List audit log entries, newest first, paginated. kind filters by action prefix (listing, blog, gallery, area, user, module, category, report, settings, push, mcp_key, donation, phone, audit); rangeDays limits to the last 7, 30 or 90 days; search matches the action text.",
    {
      kind: z.string().optional(),
      rangeDays: z.union([z.literal(7), z.literal(30), z.literal(90)]).optional(),
      search: z.string().optional(),
      ...pageArgs,
    },
    async ({ kind, rangeDays, search, page, perPage }) =>
      runTool(async () => {
        const where: Record<string, unknown> = {};
        if (rangeDays) {
          where.createdAt = {
            gte: new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000),
          };
        }
        const q = search?.trim();
        if (q) where.action = { contains: q, mode: "insensitive" };
        else if (kind && kind !== "all") {
          where.action = { startsWith: `${kind}.` };
        }
        const [total, rows] = await Promise.all([
          db.auditLog.count({ where }),
          db.auditLog.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * perPage,
            take: perPage,
            include: {
              actor: { select: { firstName: true, displayName: true, name: true, email: true } },
            },
          }),
        ]);
        const items = (
          rows as {
            id: string;
            action: string;
            entityType: string;
            entityId: string | null;
            details: unknown;
            createdAt: Date;
            actor: { firstName: string | null; name: string | null; email: string | null } | null;
          }[]
        ).map((r) => ({
          id: r.id,
          action: r.action,
          entityType: r.entityType,
          entityId: r.entityId,
          details: r.details,
          createdAt: iso(r.createdAt),
          actorName:
            effectiveDisplayName(r.actor ?? {}) || r.actor?.email || null,
        }));
        return text(paged(items, total, page, perPage));
      }),
  );
}
