// HatBodol — admin review queue, wired to the real database.
// GET /api/admin/review lists REVIEW listings; approve goes ACTIVE,
// reject goes REJECTED with a reason. Bulk approve covers the
// selected cards. Reject asks for a reason in a small modal.

"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Badge, Btn, Icon, Modal, Pagination, Toast } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import ReviewCard from "./ReviewCard";

export interface QueueItem {
  id: string;
  slug: string;
  title: string;
  author: string;
  price: number;
  originalPrice: number | null;
  description: string;
  flagReasons: string[];
  reportCount: number;
  createdAt: string;
  categoryKey: string;
  categoryBn: string;
  categoryEn: string;
  areaBn: string;
  areaEn: string;
  sellerId: string;
  sellerName: string;
  sellerLevel: string;
  sellerDeals: number;
  coverUrl: string | null;
}

const PER_PAGE = 10;

export default function AdminReview() {
  const x = useT2();
  const [items, setItems] = useState<QueueItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);
  // Set when the reject API answers needTwoFactor: the TOTP modal
  // opens and, after a correct code, retries the same reject once.
  // The reason the admin typed stays untouched while it is open.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/review?page=${page}&perPage=${PER_PAGE}`)
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as { items: QueueItem[]; total: number; totalPages: number };
        setItems(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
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
  }, [page, refreshKey]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const reload = () => {
    setLoading(true);
    setSelected([]);
    setRefreshKey((k) => k + 1);
  };

  const toggle = (id: string) =>
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id],
    );

  const approve = (id: string) => {
    setBusy(true);
    fetch(`/api/admin/review/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "approve" }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("approve failed");
        setToast(x("অনুমোদিত হয়েছে", "Approved"));
        reload();
      })
      .catch(() => setToast(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again.")))
      .finally(() => setBusy(false));
  };

  const doReject = () => {
    if (!rejectId) return;
    setBusy(true);
    fetch(`/api/admin/review/${rejectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reject", reason: rejectReason }),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => void doReject());
          return;
        }
        if (!res.ok) throw new Error("reject failed");
        setToast(x("প্রত্যাখ্যান করা হয়েছে", "Rejected"));
        setRejectId(null);
        setRejectReason("");
        reload();
      })
      .catch(() => setToast(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again.")))
      .finally(() => setBusy(false));
  };

  const bulkApprove = () => {
    if (selected.length === 0) return;
    setBusy(true);
    fetch("/api/admin/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: selected, action: "approve" }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("bulk failed");
        return res.json();
      })
      .then((d) => {
        const n = (d as { approved: number }).approved;
        setToast(x(`${n}টি অনুমোদিত হয়েছে`, `${n} approved`));
        reload();
      })
      .catch(() => setToast(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again.")))
      .finally(() => setBusy(false));
  };

  return (
    <div>
      <AdminTitle
        title={x("পর্যালোচনা প্যানেল", "Review Panel")}
        sub={x("নতুন বিজ্ঞাপন অনুমোদন করুন", "Approve new listings")}
        actions={
          <>
            <Badge t="warn" icon="Timer">
              {x("এসএলএ ২৪ ঘণ্টা", "SLA 24h")}
            </Badge>
            <Btn
              size="sm"
              v="secondary"
              icon="CheckCheck"
              st={selected.length && !busy ? "default" : "disabled"}
              onClick={bulkApprove}
            >
              {x("বাল্ক অনুমোদন", "Bulk approve")}
            </Btn>
          </>
        }
      />

      {loading ? (
        <p className="text-[14px] text-muted py-6">{x("লোড হচ্ছে…", "Loading…")}</p>
      ) : items.length === 0 ? (
        <Card className="text-center py-12 grid gap-2 justify-items-center">
          <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
            <Icon n="Inbox" s={24} />
          </span>
          <div className="font-serif font-bold text-[17px]">
            {x("পর্যালোচনা সারি খালি", "Review queue empty")}
          </div>
          <p className="text-[14px] text-muted">
            {x("সব বিজ্ঞাপন পর্যালোচনা হয়ে গেছে।", "All listings have been reviewed.")}
          </p>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-2">
            {items.map((q) => (
              <ReviewCard
                key={q.id}
                item={q}
                checked={selected.includes(q.id)}
                onToggle={toggle}
                onApprove={approve}
                onReject={(id) => {
                  setRejectId(id);
                  setRejectReason("");
                }}
              />
            ))}
          </div>
          <div className="mt-4">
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
        </>
      )}

      {rejectId && !totpRetry && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setRejectId(null)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative w-full max-w-md">
            <Modal
              title={x("প্রত্যাখ্যানের কারণ", "Reason for rejection")}
              foot={
                <>
                  <Btn v="ghost" onClick={() => setRejectId(null)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn
                    v="danger"
                    st={busy ? "disabled" : "default"}
                    onClick={() => void doReject()}
                  >
                    {x("প্রত্যাখ্যান করুন", "Reject")}
                  </Btn>
                </>
              }
            >
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={x("বিক্রেতাকে কী জানাবেন লিখুন", "Write what to tell the seller")}
                rows={3}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-line outline-none text-[14px] focus:border-accent"
              />
            </Modal>
          </div>
        </div>
      )}

      {totpRetry && (
        <TotpConfirmModal
          onClose={() => setTotpRetry(null)}
          onVerified={() => {
            const retry = totpRetry;
            setTotpRetry(null);
            retry();
          }}
        />
      )}

      {toast && (
        <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
          <Toast>{toast}</Toast>
        </div>
      )}
    </div>
  );
}
