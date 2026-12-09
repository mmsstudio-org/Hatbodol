// HatBodol — admin report panel, wired to the real database.
// Filters by status (open / resolved / all) and priority. Resolve
// asks for an action note; phone_misuse reports can unbind the
// reported user's phone; listing reports can hide the listing.

"use client";

import { useEffect, useState } from "react";
import { useT2 } from "@/lib/i18n";
import { Btn, Modal, Pagination, Segmented, Toast } from "@/components/ui";
import { AdminTitle } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import ReportCard from "./ReportCard";

export interface ReportItem {
  id: string;
  reason: string;
  details: string | null;
  priority: string;
  status: string;
  actionTaken: string | null;
  createdAt: string;
  resolvedAt: string | null;
  reporterName: string;
  reporterId: string;
  listingId: string | null;
  listingSlug: string | null;
  listingTitle: string | null;
  targetUserId: string | null;
  targetUserName: string | null;
  targetUserPhone: string | null;
  resolvedByName: string | null;
}

const PER_PAGE = 10;

export default function AdminReports() {
  const x = useT2();
  const [statusFilter, setStatusFilter] = useState(0);
  const [priorityFilter, setPriorityFilter] = useState(0);
  const [items, setItems] = useState<ReportItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [resolveId, setResolveId] = useState<string | null>(null);
  const [actionNote, setActionNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  // Set when the unbind-phone API answers needTwoFactor: the TOTP
  // modal opens and, after a correct code, retries the same unbind
  // once. Hiding a listing never needs it.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);

  const statusParam = statusFilter === 0 ? "all" : statusFilter === 1 ? "open" : "resolved";
  const priorityParam = priorityFilter === 0 ? "all" : priorityFilter === 1 ? "URGENT" : "NORMAL";

  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/admin/reports?status=${statusParam}&priority=${priorityParam}&page=${page}&perPage=${PER_PAGE}`,
    )
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as { items: ReportItem[]; total: number; totalPages: number };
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
  }, [statusParam, priorityParam, page, refreshKey]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const reload = () => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  };

  const fail = () => setToast(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));

  const patchReport = (id: string, status: string, actionTaken?: string) => {
    setBusy(true);
    fetch(`/api/admin/reports/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, actionTaken }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("resolve failed");
        setToast(x("সমাধান হয়েছে", "Resolved"));
        setResolveId(null);
        setActionNote("");
        reload();
      })
      .catch(fail)
      .finally(() => setBusy(false));
  };

  const dismiss = (id: string) => patchReport(id, "DISMISSED");

  const hideListing = (id: string) => {
    setBusy(true);
    fetch(`/api/admin/reports/${id}/hide-listing`, { method: "POST" })
      .then((res) => {
        if (!res.ok) throw new Error("hide failed");
        setToast(x("বিজ্ঞাপন লুকানো হয়েছে", "Listing hidden"));
        reload();
      })
      .catch(fail)
      .finally(() => setBusy(false));
  };

  const unbindPhone = (id: string) => {
    setBusy(true);
    fetch(`/api/admin/reports/${id}/unbind-phone`, { method: "POST" })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => unbindPhone(id));
          return;
        }
        if (!res.ok) throw new Error("unbind failed");
        setToast(x("ফোন সরানো হয়েছে", "Phone removed"));
        reload();
      })
      .catch(fail)
      .finally(() => setBusy(false));
  };

  const suspendUser = (reportId: string) => {
    const report = items.find((r) => r.id === reportId);
    if (!report?.targetUserId) return;
    setBusy(true);
    fetch(`/api/admin/users/${report.targetUserId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "suspend", reason: `report ${report.reason}` }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("suspend failed");
        patchReport(reportId, "ACTION_TAKEN", "user suspended");
      })
      .catch(fail)
      .finally(() => setBusy(false));
  };

  return (
    <div>
      <AdminTitle
        title={x("রিপোর্ট প্যানেল", "Report Panel")}
        sub={x("ব্যবহারকারীর অভিযোগ দেখুন ও ব্যবস্থা নিন", "Review complaints and take action")}
        actions={
          <>
            <Segmented
              items={[x("সব", "All"), x("খোলা", "Open"), x("সমাধান", "Resolved")]}
              active={statusFilter}
              onChange={(i) => {
                setLoading(true);
                setStatusFilter(i);
                setPage(1);
              }}
            />
            <Segmented
              items={[x("সব", "All"), x("জরুরি", "Urgent"), x("সাধারণ", "Normal")]}
              active={priorityFilter}
              onChange={(i) => {
                setLoading(true);
                setPriorityFilter(i);
                setPage(1);
              }}
            />
          </>
        }
      />

      {loading ? (
        <p className="text-[14px] text-muted py-6">{x("লোড হচ্ছে…", "Loading…")}</p>
      ) : items.length === 0 ? (
        <p className="text-[14px] text-muted py-6">
          {x("কোনো রিপোর্ট পাওয়া যায়নি।", "No reports found.")}
        </p>
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-2">
            {items.map((r) => (
              <ReportCard
                key={r.id}
                report={r}
                onDismiss={dismiss}
                onResolve={(id) => {
                  setResolveId(id);
                  setActionNote("");
                }}
                onHideListing={hideListing}
                onUnbindPhone={unbindPhone}
                onSuspendUser={suspendUser}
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

      {resolveId && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setResolveId(null)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative w-full max-w-md">
            <Modal
              title={x("কী ব্যবস্থা নেওয়া হলো", "What action was taken")}
              foot={
                <>
                  <Btn v="ghost" onClick={() => setResolveId(null)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn
                    st={busy ? "disabled" : "default"}
                    onClick={() => void patchReport(resolveId, "ACTION_TAKEN", actionNote)}
                  >
                    {x("সমাধান করুন", "Resolve")}
                  </Btn>
                </>
              }
            >
              <textarea
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                placeholder={x("যেমন: বিক্রেতাকে সতর্ক করা হয়েছে", "e.g. seller was warned")}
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
