// HatBodol — admin report panel, wired to the real database.
// Filters by status (open / resolved / all) and priority. Resolve
// asks for an action note; phone_misuse reports can unbind the
// reported user's phone; listing reports can hide the listing.

"use client";

import { toast } from "react-toastify";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { Btn, Modal, Pagination, Segmented,
  SkeletonCardGrid,
} from "@/components/ui";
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
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState(0);
  const [priorityFilter, setPriorityFilter] = useState(0);
  const [page, setPage] = useState(1);
  const [resolveId, setResolveId] = useState<string | null>(null);
  const [actionNote, setActionNote] = useState("");
  const [busy, setBusy] = useState(false);
  // Set when the unbind-phone API answers needTwoFactor: the TOTP
  // modal opens and, after a correct code, retries the same unbind
  // once. Hiding a listing never needs it.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);

  const statusParam = statusFilter === 0 ? "all" : statusFilter === 1 ? "open" : "resolved";
  const priorityParam = priorityFilter === 0 ? "all" : priorityFilter === 1 ? "URGENT" : "NORMAL";

  const { data, isFetching: loading } = useQuery({
    queryKey: ["admin", "reports", statusParam, priorityParam, page],
    queryFn: () =>
      apiGet<{ items: ReportItem[]; total: number; totalPages: number }>(
        `/api/admin/reports?status=${statusParam}&priority=${priorityParam}&page=${page}&perPage=${PER_PAGE}`,
      ),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const reload = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "reports"] });
  };

  const fail = () => toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));

  const patchReportMutation = useMutation({
    mutationFn: (values: { id: string; status: string; actionTaken?: string }) =>
      apiSend(`/api/admin/reports/${values.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: values.status, actionTaken: values.actionTaken }),
      }),
    onMutate: () => {
      setBusy(true);
    },
    onSuccess: () => {
      toast.success(x("সমাধান হয়েছে", "Resolved"));
      setResolveId(null);
      setActionNote("");
      reload();
    },
    onError: fail,
    onSettled: () => {
      setBusy(false);
    },
  });

  const patchReport = (id: string, status: string, actionTaken?: string) => {
    patchReportMutation.mutate({ id, status, actionTaken });
  };

  const dismiss = (id: string) => patchReport(id, "DISMISSED");

  const hideListingMutation = useMutation({
    mutationFn: (id: string) =>
      apiSend(`/api/admin/reports/${id}/hide-listing`, { method: "POST" }),
    onMutate: () => {
      setBusy(true);
    },
    onSuccess: () => {
      toast.success(x("বিজ্ঞাপন লুকানো হয়েছে", "Listing hidden"));
      reload();
    },
    onError: fail,
    onSettled: () => {
      setBusy(false);
    },
  });

  const hideListing = (id: string) => {
    hideListingMutation.mutate(id);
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
        toast.success(x("ফোন সরানো হয়েছে", "Phone removed"));
        reload();
      })
      .catch(fail)
      .finally(() => setBusy(false));
  };

  const suspendUserMutation = useMutation({
    mutationFn: (values: { userId: string; reason: string; reportId: string }) =>
      apiSend(`/api/admin/users/${values.userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "suspend", reason: values.reason }),
      }),
    onMutate: () => {
      setBusy(true);
    },
    onSuccess: (_d, values) => {
      patchReport(values.reportId, "ACTION_TAKEN", "user suspended");
    },
    onError: fail,
    onSettled: () => {
      setBusy(false);
    },
  });

  const suspendUser = (reportId: string) => {
    const report = items.find((r) => r.id === reportId);
    if (!report?.targetUserId) return;
    suspendUserMutation.mutate({
      userId: report.targetUserId,
      reason: `report ${report.reason}`,
      reportId,
    });
  };

  return (
    <div>
      <AdminTitle
        title={x("রিপোর্ট প্যানেল", "Report Panel")}
        sub={x("ব্যবহারকারীর অভিযোগ দেখুন ও ব্যবস্থা নিন", "Review complaints and take action")}
        actions={
          <div className="flex flex-wrap gap-3">
            <div className="grid gap-1">
              <span className="text-[12px] font-medium text-muted">{x("অবস্থা", "Status")}</span>
              <Segmented
                items={[x("সব", "All"), x("খোলা", "Open"), x("সমাধান", "Resolved")]}
                active={statusFilter}
                onChange={(i) => {
                  setStatusFilter(i);
                  setPage(1);
                }}
              />
            </div>
            <div className="grid gap-1">
              <span className="text-[12px] font-medium text-muted">{x("অগ্রাধিকার", "Priority")}</span>
              <Segmented
                items={[x("সব", "All"), x("জরুরি", "Urgent"), x("সাধারণ", "Normal")]}
                active={priorityFilter}
                onChange={(i) => {
                  setPriorityFilter(i);
                  setPage(1);
                }}
              />
            </div>
          </div>
        }
      />

      {loading ? (
        <SkeletonCardGrid cards={4} image={false} label={x("রিপোর্ট লোড হচ্ছে", "Loading reports")} className="grid gap-3 lg:grid-cols-2" />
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
            className="absolute inset-0 bg-black/50"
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

      
    </div>
  );
}
