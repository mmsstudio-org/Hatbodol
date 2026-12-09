// HatBodol — donation verification, wired to the real database.
// Pending donations first; verify stamps verifiedAt and notifies
// the donor. The public meter reads the monthly cost setting and
// this month's verified total; publishing saves the monthly cost.

"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Chip, Pagination, Toast } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import DonationRow from "./DonationRow";
import PublicMeter from "./PublicMeter";

export interface DonationItem {
  id: string;
  senderName: string | null;
  senderNumber: string;
  trxId: string;
  amount: number;
  status: string;
  note: string | null;
  createdAt: string;
  verifiedAt: string | null;
  donorName: string | null;
  verifiedByName: string | null;
}

const PER_PAGE = 10;

export default function AdminDonations() {
  const x = useT2();
  const [items, setItems] = useState<DonationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [cost, setCost] = useState("1200");
  const [collected, setCollected] = useState(0);

  const statusParam =
    statusFilter === 0 ? "all" : statusFilter === 1 ? "PENDING" : statusFilter === 2 ? "VERIFIED" : "REJECTED";

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/donations?status=${statusParam}&page=${page}&perPage=${PER_PAGE}`)
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as {
          items: DonationItem[];
          total: number;
          totalPages: number;
          collectedThisMonth: number;
          monthlyCost: number;
        };
        setItems(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setCollected(data.collectedThisMonth);
        setCost(String(data.monthlyCost));
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setItems([]);
        setTotal(0);
        setTotalPages(1);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [statusParam, page, refreshKey]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const reload = () => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  };

  const setStatus = (id: string, status: "VERIFIED" | "REJECTED") => {
    fetch(`/api/admin/donations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("verify failed");
        setToast(
          status === "VERIFIED"
            ? x("যাচাইকৃত", "Verified")
            : x("বাতিল", "Rejected"),
        );
        reload();
      })
      .catch(() =>
        setToast(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again.")),
      );
  };

  const publishCost = () => {
    const n = Number(cost);
    if (!Number.isInteger(n) || n < 0) {
      setToast(x("সঠিক অঙ্ক দিন।", "Enter a valid amount."));
      return;
    }
    fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ segment: "BASIC", key: "monthly_cost_bdt", value: n }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("save failed");
        setToast(x("প্রকাশ করা হয়েছে", "Published"));
      })
      .catch(() =>
        setToast(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again.")),
      );
  };

  const c = Number(cost) || 0;
  const pct = c > 0 ? Math.min(100, Math.round((collected / c) * 100)) : 0;

  return (
    <div>
      <AdminTitle
        title={x("অনুদান যাচাই", "Donation Verification")}
        sub={x("বিকাশ ট্রানজেকশন যাচাই করুন", "Verify bKash transactions")}
      />

      <div className="flex gap-2 flex-wrap mb-4">
        {[x("সব", "All"), x("অপেক্ষমাণ", "Pending"), x("যাচাইকৃত", "Verified"), x("বাতিল", "Rejected")].map(
          (label, i) => (
            <Chip
              key={label}
              on={statusFilter === i}
              onClick={() => {
                setLoading(true);
                setStatusFilter(i);
                setPage(1);
              }}
            >
              {label}
            </Chip>
          ),
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-3 content-start">
          {loading ? (
            <p className="text-[14px] text-muted py-6">{x("লোড হচ্ছে…", "Loading…")}</p>
          ) : items.length === 0 ? (
            <Card className="text-center py-10 text-muted">
              {x("কোনো অনুদান নেই", "No donations")}
            </Card>
          ) : (
            items.map((d) => (
              <DonationRow
                key={d.id}
                donation={d}
                onVerify={(id) => setStatus(id, "VERIFIED")}
                onReject={(id) => setStatus(id, "REJECTED")}
              />
            ))
          )}
          <div className="mt-1">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              perPage={PER_PAGE}
              onChange={(p) => {
                setLoading(true);
                setPage(p);
              }}
            />
          </div>
        </div>

        <PublicMeter
          cost={cost}
          collected={String(collected)}
          pct={pct}
          onCostChange={setCost}
          onPublish={publishCost}
        />
      </div>

      {toast && (
        <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
          <Toast>{toast}</Toast>
        </div>
      )}
    </div>
  );
}
