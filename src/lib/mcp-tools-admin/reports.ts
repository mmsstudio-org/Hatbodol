// HatBadal — MCP admin reports tools.

import { z } from "zod";
import { effectiveDisplayName } from "@/lib/display-name";
import db from "@/lib/db";
import { notifyUser } from "@/lib/push";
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

export function registerReportTools(tool: GatedTool, ctx: McpCtx): void {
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
          reporter: { id: string; firstName: string | null; name: string | null; email: string | null } | null;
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
              reporterId: r.reporter?.id ?? null,
              reporterName:
                r.reporter ? effectiveDisplayName(r.reporter) || r.reporter.email : null,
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
        })) as { id: string; reporterId: string | null; listingId: string | null } | null;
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
        if (resolved && report.reporterId) {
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

}
