// HatBadal — MCP admin donations tools.

import { z } from "zod";
import { effectiveDisplayName } from "@/lib/display-name";
import db from "@/lib/db";
import {
  iso,
  pageArgs,
  paged,
  runTool,
  text,
  type GatedTool,
  type McpCtx,
} from "@/lib/mcp-toolkit";

export function registerDonationTools(tool: GatedTool, ctx: McpCtx): void {
  void ctx;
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

}
