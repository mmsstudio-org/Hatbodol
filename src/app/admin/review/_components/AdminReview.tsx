// HatBodol — admin review queue, wired to the real database.
// GET /api/admin/review lists REVIEW listings; approve goes ACTIVE,
// reject goes REJECTED with a reason. Bulk approve covers the
// selected cards. Reject asks for a reason in a small modal.

"use client";

import { toast } from "react-toastify";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import { Badge, Btn, Icon, Modal, NativeSelect, Pagination, SkeletonList,
} from "@/components/ui";
import {
  LISTING_SORT_OPTIONS,
  type ListingSort,
} from "@/lib/listing-sort";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import ReviewCard from "./ReviewCard";
import { useModules } from "@/lib/modules-client";

const MODULE_FILTERS: [string, [string, string]][] = [
  ["all", ["সব মডিউল", "All modules"]],
  ["books", ["বই", "Books"]],
  ["new_books", ["নতুন বই", "New books"]],
  ["mess_seats", ["মেস সিট", "Mess seats"]],
  ["household_items", ["গৃহস্থালি", "Household"]],
  ["mess_leaving", ["মেস ছাড়ছি", "Mess leaving"]],
  ["giveaway", ["ফ্রি বই", "Free books"]],
  ["book_swap", ["বই অদলবদল", "Book swap"]],
];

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
  resubmitCount: number;
  createdAt: string;
  categoryKey: string;
  categoryBn: string;
  categoryEn: string;
  areaBn: string;
  areaEn: string;
  upazilaBn: string | null;
  upazilaEn: string | null;
  districtBn: string | null;
  districtEn: string | null;
  sellerId: string;
  sellerName: string;
  sellerPhoneVerified: boolean;
  sellerDeals: number;
  sellerTrusted: boolean;
  module: string;
  coverUrl: string | null;
}

const PER_PAGE = 10;

export default function AdminReview() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<ListingSort>("oldest");
  const [selected, setSelected] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const modules = useModules();

  useEffect(() => {
    const next = qInput.trim();
    if (next === q) return;
    const t = setTimeout(() => {
      setQ(next);
      setPage(1);
      setSelected([]);
    }, 350);
    return () => clearTimeout(t);
  }, [qInput, q]);

  const enabledModuleValues = new Set<string>(["books"]);
  for (const m of modules ?? []) {
    if (m.isEnabled || m.key === "books") {
      enabledModuleValues.add(
        m.key === "mess_leaving_bundle" ? "mess_leaving" : m.key,
      );
    }
  }
  const moduleOptions = MODULE_FILTERS.filter(
    ([k]) => k === "all" || enabledModuleValues.has(k),
  );
  // A module switched off while selected falls back to All.
  const effectiveModuleFilter =
    modules &&
    moduleFilter !== "all" &&
    !enabledModuleValues.has(moduleFilter)
      ? "all"
      : moduleFilter;
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);
  // Set when the reject API answers needTwoFactor: the TOTP modal
  // opens and, after a correct code, retries the same reject once.
  // The reason the admin typed stays untouched while it is open.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);

  const { data, isFetching: loading } = useQuery({
    queryKey: ["admin", "review", page, sort, q, effectiveModuleFilter],
    queryFn: () =>
      apiGet<{
        items: QueueItem[];
        total: number;
        totalPages: number;
        moduleCounts: Record<string, number>;
      }>(
        `/api/admin/review?page=${page}&perPage=${PER_PAGE}&sort=${sort}&module=${effectiveModuleFilter}&q=${encodeURIComponent(q)}`,
      ),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const reload = () => {
    setSelected([]);
    void queryClient.invalidateQueries({ queryKey: ["admin", "review"] });
  };

  const toggle = (id: string) =>
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id],
    );

  const approveMutation = useMutation({
    mutationFn: (id: string) =>
      apiSend(`/api/admin/review/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve" }),
      }),
    onMutate: () => {
      setBusy(true);
    },
    onSuccess: () => {
      toast.success(x("অনুমোদিত হয়েছে", "Approved"));
      reload();
    },
    onError: () => {
      toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));
    },
    onSettled: () => {
      setBusy(false);
    },
  });

  const approve = (id: string) => {
    approveMutation.mutate(id);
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
        toast.success(x("প্রত্যাখ্যান করা হয়েছে", "Rejected"));
        setRejectId(null);
        setRejectReason("");
        reload();
      })
      .catch(() => toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again.")))
      .finally(() => setBusy(false));
  };

  const bulkApproveMutation = useMutation({
    mutationFn: (ids: string[]) =>
      apiSend<{ approved: number }>("/api/admin/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, action: "approve" }),
      }),
    onMutate: () => {
      setBusy(true);
    },
    onSuccess: (d) => {
      toast.success(x(`${num(d.approved, lang)}টি অনুমোদিত হয়েছে`, `${d.approved} approved`));
      reload();
    },
    onError: () => {
      toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));
    },
    onSettled: () => {
      setBusy(false);
    },
  });

  const bulkApprove = () => {
    if (selected.length === 0) return;
    bulkApproveMutation.mutate(selected);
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
            <button
              type="button"
              disabled={busy}
              aria-disabled={selected.length === 0 || busy}
              title={
                selected.length === 0
                  ? x("আগে কার্ড বাছাই করুন", "Select cards first")
                  : undefined
              }
              onClick={bulkApprove}
              className={`inline-flex h-10 items-center gap-1.5 rounded-[6px] px-3.5 text-[13.5px] font-semibold cursor-pointer disabled:cursor-not-allowed ${
                selected.length > 0
                  ? "bg-accent text-accent-c hover:bg-accent-h"
                  : "bg-accent-s text-accent border border-accent/50 hover:border-accent"
              }`}
            >
              <Icon n="CheckCheck" s={16} />
              {x("সব অনুমোদন", "Approve selected")}
              <span className="tabular-nums">({num(selected.length, lang)})</span>
            </button>
          </>
        }
      />

      {/* Compact sticky filter bar, same shape as admin listings:
          search + enabled modules only + sort, stuck under the
          admin header while the queue scrolls. */}
      <div className="sticky top-14 lg:top-16 z-20 bg-bg py-2 mb-3 border-b border-line">
        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setQ(qInput.trim());
              setPage(1);
              setSelected([]);
            }}
            className="flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line basis-full sm:basis-auto sm:flex-1 min-w-0"
          >
            <Icon n="Search" s={18} c="text-muted" />
            <input
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder={x("Title, slug, ID, বিক্রেতা, email, phone", "Title, slug, ID, seller, email, phone")}
              aria-label={x("পর্যালোচনার বিজ্ঞাপন খুঁজুন", "Search review queue")}
              className="flex-1 bg-transparent outline-none min-w-0 text-[14px] placeholder:text-muted"
            />
          </form>
          <NativeSelect
            ariaLabel={x("মডিউল অনুযায়ী", "Filter by module")}
            value={effectiveModuleFilter}
            onChange={(v) => {
              setModuleFilter(v);
              setPage(1);
              setSelected([]);
            }}
            className="flex-1 min-w-[132px] sm:flex-none sm:w-44"
            options={moduleOptions.map(([k, label]) => ({
              value: k,
              label: `${x(label[0], label[1])}${data?.moduleCounts ? ` (${num(data.moduleCounts[k] ?? 0, lang)})` : ""}`,
            }))}
          />
          <NativeSelect
            ariaLabel={x("সাজান", "Sort review queue")}
            value={sort}
            onChange={(v) => {
              setSort(v as ListingSort);
              setPage(1);
              setSelected([]);
            }}
            className="flex-1 min-w-[150px] sm:flex-none sm:w-48"
            options={LISTING_SORT_OPTIONS.map(([v, bn, en]) => ({
              value: v,
              label: x(bn, en),
            }))}
          />
        </div>
      </div>

      {loading ? (
        <SkeletonList rows={4} avatar label={x("পর্যালোচনা সারি লোড হচ্ছে", "Loading review queue")} />
      ) : items.length === 0 ? (
        <Card className="text-center py-12 grid gap-2 justify-items-center">
          <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
            <Icon n="Inbox" s={24} />
          </span>
          <div className="font-serif font-bold text-[17px]">
            {x("পর্যালোচনা সারি খালি", "Review queue empty")}
          </div>
          <p className="text-[14px] text-muted">
            {q || effectiveModuleFilter !== "all"
              ? x("এই খোঁজে কোনো বিজ্ঞাপন পাওয়া যায়নি।", "No listings match this search.")
              : x("সব বিজ্ঞাপন পর্যালোচনা হয়ে গেছে।", "All listings have been reviewed.")}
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
                setPage(p);
              }}
            />
          </div>
        </>
      )}

      {rejectId && !totpRetry && (
        <div className="overlay-enter fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setRejectId(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full max-w-md">
            <Modal
              onClose={() => setRejectId(null)}
              closeLabel={x("বন্ধ", "Close")}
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

      
    </div>
  );
}
