// HatBodol — donor list with search and pagination. Each row
// shows the name, TrxID, admin-only amount, server-verified state
// and date. There are no manual verify actions.

"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { Pagination, SkeletonList,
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

export default function AdminDonations() {
  const x = useT2();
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
      }>(`/api/admin/donations?page=${page}&perPage=${PER_PAGE}${qParam}`),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  return (
    <div>
      <AdminTitle
        title={x("অনুদান", "Donations")}
        sub={x("যারা সহায়তা জানিয়েছেন", "People who recorded a donation")}
      />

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
          <Card className="text-center py-10 text-muted">
            {x("কোনো অনুদান নেই", "No donations")}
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
