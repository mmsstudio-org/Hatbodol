// HatBodol — donor list, no verify actions (Batch 2 Step 8).
// The verification flow is gone, so there are no verify / reject
// buttons and no monthly meter. Just the list, with search and
// pagination. Old rows still show their TrxID / sender number when
// present; new rows have neither.

"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { Pagination } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import DonationRow from "./DonationRow";

export interface DonationItem {
  id: string;
  senderName: string | null;
  senderNumber: string | null;
  trxId: string | null;
  amount: number | null;
  status: string;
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
  const { data, isFetching: loading } = useQuery({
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
          placeholder={x("নাম, নম্বর বা ট্রানজেকশন আইডি খুঁজুন", "Search name, number or TrxID")}
          className="w-full max-w-md h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
        />
      </div>

      <div className="grid gap-3 content-start">
        {loading ? (
          <p className="text-[14px] text-muted py-6">{x("লোড হচ্ছে…", "Loading…")}</p>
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
