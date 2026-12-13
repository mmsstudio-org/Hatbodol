// HatBodol — admin dashboard, real numbers only.
// Every number comes from GET /api/admin/dashboard: user and listing
// counts, pending review, open reports, proposals, confirmed sales
// and verified donations in the selected range (total amount plus
// count, admin only), plus recent AuditLog rows.

"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import {
  BarChart,
  BarLabels,
  Icon,
  Money,
  Segmented,
  SkeletonDashboard,
} from "@/components/ui";
import {
  AdminErrorState,
  AdminStat,
  AdminTitle,
  Card,
  formatAdminDateTime,
} from "@/app/admin/_components/AdminUI";
import { auditActionLabel, auditEntityLabel } from "@/lib/audit-labels";

interface DashboardData {
  range: number;
  totals: {
    users: number;
    activeListings: number;
    pendingReview: number;
    openReports: number;
    proposalsToday: number;
    proposalsRange: number;
    salesRange: number;
    donationsRange: { count: number; amount: number };
  };
  salesByDay: { label: string; count: number }[];
  topAreas: { areaId: string; nameBn: string; nameEn: string; count: number }[];
  recentActivity: {
    id: string;
    action: string;
    entityType: string;
    entityId: string | null;
    createdAt: string;
    actorName: string | null;
  }[];
}

export default function AdminDashboard() {
  const x = useT2();
  const lang = useLang();
  const [range, setRange] = useState<7 | 30>(7);

  const { data, isFetching: loading, isError, refetch } = useQuery({
    queryKey: ["admin", "dashboard", range],
    queryFn: () => apiGet<DashboardData>(`/api/admin/dashboard?range=${range}`),
  });

  const changeRange = (i: number) => {
    setRange(i === 1 ? 30 : 7);
  };

  const t = data?.totals;
  const maxArea = Math.max(1, ...(data?.topAreas.map((a) => a.count) ?? [1]));

  const fmt = (iso: string) => formatAdminDateTime(iso, lang);

  return (
    <div>
      <AdminTitle
        title={x("ড্যাশবোর্ড", "Dashboard")}
        sub={x("সাইটের আসল সংখ্যা", "Real numbers from the site")}
        actions={
          <Segmented
            items={[x("৭ দিন", "7d"), x("৩০ দিন", "30d")]}
            active={range === 30 ? 1 : 0}
            onChange={changeRange}
          />
        }
      />

      {isError && !data ? (
        <AdminErrorState onRetry={() => void refetch()} />
      ) : loading && !data ? (
        <SkeletonDashboard label={x("ড্যাশবোর্ড লোড হচ্ছে", "Loading dashboard")} />
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
            <AdminStat label={x("ব্যবহারকারী", "Users")} value={t?.users ?? 0} icon="Users" />
            <AdminStat label={x("সক্রিয় বিজ্ঞাপন", "Active")} value={t?.activeListings ?? 0} icon="BookOpen" />
            <AdminStat
              label={x(`প্রস্তাব (${num(range, lang)} দিন)`, `Proposals (${range}d)`)}
              value={t?.proposalsRange ?? 0}
              sub={x(`আজ ${num(t?.proposalsToday ?? 0, lang)}টি`, `${t?.proposalsToday ?? 0} today`)}
              icon="Handshake"
            />
            <AdminStat
              label={x(`নিশ্চিত বিক্রি (${num(range, lang)} দিন)`, `Sales (${range}d)`)}
              value={t?.salesRange ?? 0}
              icon="BadgeCheck"
            />
            <AdminStat
              label={x("পর্যালোচনা", "Reviews")}
              value={t?.pendingReview ?? 0}
              icon="Hourglass"
              warn={(t?.pendingReview ?? 0) > 0}
            />
            <AdminStat
              label={x("রিপোর্ট", "Reports")}
              value={t?.openReports ?? 0}
              icon="Flag"
              warn={(t?.openReports ?? 0) > 0}
            />
            <AdminStat
              label={x(
                `অনুদান (${num(range, lang)} দিন)`,
                `Donations (${range}d)`,
              )}
              value={<Money v={t?.donationsRange.amount ?? 0} />}
              sub={x(
                `${num(t?.donationsRange.count ?? 0, lang)}টি অনুদান`,
                `${t?.donationsRange.count ?? 0} ${(t?.donationsRange.count ?? 0) === 1 ? "donation" : "donations"}`,
              )}
              icon="HandCoins"
            />
          </div>

          <div className="grid lg:grid-cols-[2fr_1fr] gap-4 mt-4">
            <Card>
              <div className="font-semibold mb-3">
                {x(`সাপ্তাহিক নিশ্চিত বিক্রি`, `Confirmed sales, last ${range} days`)}
              </div>
              {(data?.salesByDay ?? []).every((d) => d.count === 0) ? (
                <div className="grid place-items-center rounded-lg border border-dashed border-line bg-surface2 px-4 py-10 text-center">
                  <Icon n="ChartColumn" s={28} c="text-muted" />
                  <p className="mt-2 text-[14px] text-muted">
                    {x("এই সময়ে এখনো কোনো নিশ্চিত বিক্রি নেই।", "No confirmed sales in this period yet.")}
                  </p>
                </div>
              ) : (
                <>
                  <BarChart data={data?.salesByDay.map((d) => d.count) ?? []} />
                  <BarLabels labels={data?.salesByDay.map((d) => d.label) ?? []} />
                </>
              )}
            </Card>
            <Card>
              <div className="font-semibold mb-3">{x("শীর্ষ এলাকা", "Top areas")}</div>
              {(data?.topAreas.length ?? 0) === 0 ? (
                <p className="text-[13px] text-muted">
                  {x("এখনো কোনো সক্রিয় বিজ্ঞাপন নেই।", "No active listings yet.")}
                </p>
              ) : (
                data?.topAreas.map((a) => (
                  <div key={a.areaId} className="mb-2.5">
                    <div className="flex items-baseline justify-between gap-2 text-[13px]">
                      <span className="min-w-0 break-words">{x(a.nameBn, a.nameEn)}</span>
                      <span className="shrink-0 rounded-full bg-surface2 px-2 py-0.5 text-[12.5px] font-bold tabular-nums">
                        {num(a.count, lang)} {x("টি বিজ্ঞাপন", a.count === 1 ? "listing" : "listings")}
                      </span>
                    </div>
                    <div className="h-1.5 bg-line rounded-full">
                      <div
                        className="h-full bg-accent rounded-full"
                        style={{ width: `${Math.round((a.count / maxArea) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </Card>
          </div>

          <Card className="mt-4">
            <div className="font-semibold mb-2">
              {x("সাম্প্রতিক কার্যক্রম", "Recent activity")}
            </div>
            {(data?.recentActivity.length ?? 0) === 0 ? (
              <p className="text-[14px] text-muted py-2">
                {x("এখনো কোনো কার্যক্রম নেই।", "No activity yet.")}
              </p>
            ) : (
              data?.recentActivity.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-wrap gap-x-3 gap-y-0.5 py-2.5 border-t border-dashed border-line text-[14px] items-start"
                >
                  <b className="min-w-24 max-w-56 shrink-0 break-words">
                    {a.actorName ?? x("সিস্টেম", "System")}
                  </b>
                  <span className="flex-1 min-w-40 break-words">
                    {auditActionLabel(a.action, lang)}
                    {a.entityId ? ` · ${auditEntityLabel(a.entityType, lang)}` : ""}
                  </span>
                  <span className="text-muted shrink-0 text-[12px]">
                    {fmt(a.createdAt)}
                  </span>
                </div>
              ))
            )}
          </Card>
        </>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
        {[
          { href: "/admin/review", icon: "ClipboardCheck", label: x("পর্যালোচনা প্যানেল", "Review Panel") },
          { href: "/admin/reports", icon: "Flag", label: x("রিপোর্ট প্যানেল", "Report Panel") },
          { href: "/admin/donations", icon: "HandCoins", label: x("অনুদান যাচাই", "Donation Verification") },
          { href: "/admin/new-books", icon: "BookPlus", label: x("নতুন বই (প্রস্তুতি)", "New Books (prep)") },
        ].map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="bg-surface border border-line rounded-lg p-4 flex items-center gap-3 hover:bg-surface2"
          >
            <span className="w-10 h-10 rounded-lg bg-surface2 grid place-items-center text-accent">
              <Icon n={s.icon} />
            </span>
            <span className="flex-1 font-medium">{s.label}</span>
            <Icon n="ArrowRight" s={16} c="text-muted" />
          </Link>
        ))}
      </div>
    </div>
  );
}
