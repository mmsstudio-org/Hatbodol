// HatBodol — donor list with search and pagination, topped by
// verified totals for the last 7 and 30 days. Each row shows the
// name, TrxID, admin-only amount, server-verified state and date.
// There are no manual verify actions.

"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { num, useLang, useT2 } from "@/lib/i18n";
import {
  Icon,
  Money,
  Pagination,
  SkeletonBlock,
  SkeletonList,
} from "@/components/ui";
import { AdminErrorState, AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import DonationRow from "./DonationRow";

export interface DonationItem {
  id: string;
  senderName: string | null;
  amount: number | null;
  trxId: string;
  status: string;
  verifiedAt: string | null;
  createdAt: string;
  donorName: string | null;
  donorEmail: string | null;
}

const PER_PAGE = 10;

interface DonationSummary {
  count: number;
  amount: number;
}

function SummaryCard({
  label,
  summary,
}: {
  label: string;
  summary: DonationSummary;
}) {
  const x = useT2();
  const lang = useLang();
  return (
    <Card className="h-full grid gap-1 content-start">
      <div className="flex items-center justify-between gap-2 text-muted text-[12px] leading-tight">
        <span className="min-w-0">{label}</span>
        <Icon n="HandCoins" s={15} c="shrink-0" />
      </div>
      <div className="font-serif font-bold text-[24px] leading-tight tabular-nums">
        <Money v={summary.amount} />
      </div>
      <div className="text-[12px] text-muted leading-tight">
        {x(
          `${num(summary.count, lang)}টি যাচাইকৃত অনুদান`,
          `${summary.count} verified ${summary.count === 1 ? "donation" : "donations"}`,
        )}
      </div>
    </Card>
  );
}

export default function AdminDonations() {
  const x = useT2();
  const lang = useLang();
  const [page, setPage] = useState(1);
  const [typedQ, setTypedQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(typedQ.trim()), 400);
    return () => clearTimeout(t);
  }, [typedQ]);

  const qParam = debouncedQ ? `&q=${encodeURIComponent(debouncedQ)}` : "";
  const { data, isFetching: loading, isError, refetch } = useQuery({
    queryKey: ["admin", "donations", debouncedQ, page],
    queryFn: () =>
      apiGet<{
        items: DonationItem[];
        total: number;
        totalPages: number;
        summary: { last7: DonationSummary; last30: DonationSummary };
      }>(`/api/admin/donations?page=${page}&perPage=${PER_PAGE}${qParam}`),
  });
  const summary = data?.summary;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  return (
    <div>
      <AdminTitle
        title={x("অনুদান", "Donations")}
        sub={x("যারা সহায়তা জানিয়েছেন", "People who recorded a donation")}
      />

      {loading && !data ? (
        <div
          className="grid sm:grid-cols-2 gap-3 mb-4"
          aria-busy="true"
          aria-label={x("অনুদানের হিসাব লোড হচ্ছে", "Loading donation totals")}
        >
          {[0, 1].map((i) => (
            <Card key={i} className="grid gap-2" >
              <div aria-hidden className="grid gap-2">
                <SkeletonBlock className="h-3.5 w-32" />
                <SkeletonBlock className="h-7 w-28" />
                <SkeletonBlock className="h-3.5 w-36" />
              </div>
            </Card>
          ))}
        </div>
      ) : summary ? (
        <div className="grid sm:grid-cols-2 gap-3 mb-4">
          <SummaryCard
            label={x(
              `শেষ ${num(7, lang)} দিনের অনুদান`,
              "Donations, last 7 days",
            )}
            summary={summary.last7}
          />
          <SummaryCard
            label={x(
              `শেষ ${num(30, lang)} দিনের অনুদান`,
              "Donations, last 30 days",
            )}
            summary={summary.last30}
          />
        </div>
      ) : null}

      <div className="mb-4">
        <input
          value={typedQ}
          onChange={(e) => {
            setTypedQ(e.target.value);
            setPage(1);
          }}
          placeholder={x("নাম বা ট্রানজেকশন আইডি খুঁজুন", "Search name or TrxID")}
          className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
      </div>

      <div className="grid gap-3 content-start">
        {isError && !data ? (
          <AdminErrorState onRetry={() => void refetch()} />
        ) : loading && !data ? (
          <SkeletonList rows={5} avatar label={x("অনুদান লোড হচ্ছে", "Loading donations")} />
        ) : items.length === 0 ? (
          <Card className="text-center py-10 grid gap-2 justify-items-center">
            <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
              <Icon n="HandCoins" s={24} />
            </span>
            <p className="text-[14px] text-muted">
              {debouncedQ
                ? x(
                    "এই খোঁজে কোনো অনুদান পাওয়া যায়নি।",
                    "No donations match this search.",
                  )
                : x("এখনো কোনো অনুদান নেই।", "No donations yet.")}
            </p>
          </Card>
        ) : (
          items.map((d) => <DonationRow key={d.id} donation={d} />)
        )}
        <div className="mt-1">
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            perPage={PER_PAGE}
            onChange={(p) => {
              setPage(p);
            }}
          />
        </div>
      </div>
    </div>
  );
}
