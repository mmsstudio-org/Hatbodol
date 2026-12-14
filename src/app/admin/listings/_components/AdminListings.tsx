// HatBodol — admin listings, wired to the real database.
// Status filter + search, paginated. Hide / unhide / reject /
// revert a sold listing back to Active /
// delete, every action audit-logged on the server.

"use client";

import { toast } from "react-toastify";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import {
  Badge,
  Btn,
  NativeSelect,
  Icon,
  Modal,
  Money,
  Pagination,
  Status,
    SkeletonList,
} from "@/components/ui";
import { AdminTitle, Card, openListing, openListingFromCard } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import RevertSoldModal from "@/components/listings/RevertSoldModal";
import { ListingThumb } from "@/components/ui/BookCover";
import { useModules } from "@/lib/modules-client";
import {
  LISTING_SORT_OPTIONS,
  type ListingSort,
} from "@/lib/listing-sort";

interface AdminListingRow {
  id: string;
  slug: string;
  title: string;
  author: string;
  price: number;
  status: string;
  createdAt: string;
  categoryBn: string;
  categoryEn: string;
  areaBn: string;
  areaEn: string;
  sellerId: string;
  sellerName: string;
  coverUrl: string | null;
  proposalsCount: number;
  reportsCount: number;
  soldMarkedByBuyer?: boolean;
  soldRevertDeadline?: string | null;
  soldRevertExpired?: boolean;
  module: string;
}

const FILTERS: [string, [string, string]][] = [
  ["all", ["সব", "All"]],
  ["active", ["সক্রিয়", "Active"]],
  ["review", ["পর্যালোচনায়", "Review"]],
  ["reserved", ["রিজার্ভড", "Reserved"]],
  ["sold", ["বিক্রি", "Sold"]],
  ["assumed_sold", ["বিক্রি ধরা", "Assumed sold"]],
  ["expired", ["মেয়াদ শেষ", "Expired"]],
  ["hidden", ["লুকানো", "Hidden"]],
  ["rejected", ["প্রত্যাখ্যাত", "Rejected"]],
];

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

const PER_PAGE = 10;

export default function AdminListings() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [filter, setFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [sort, setSort] = useState<ListingSort>("newest");
  const modules = useModules();
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminListingRow | null>(null);
  const [rejectRow, setRejectRow] = useState<AdminListingRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [revertRow, setRevertRow] = useState<AdminListingRow | null>(null);
  // Set when a delete / reject API answers needTwoFactor: the TOTP
  // modal opens and, after a correct code, retries the same action
  // once. Hide / unhide never need it.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);

  // Debounced search: typing only updates qInput. After 350ms of
  // quiet the trimmed text becomes the query and pagination resets
  // to page 1, so there is no request per keystroke. The fetch
  // signal cancels a superseded request, and React Query keys keep
  // any late response from replacing the current result.
  useEffect(() => {
    const next = qInput.trim();
    if (next === q) return;
    const timer = setTimeout(() => {
      setQ(next);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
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

  const listingsKey = ["admin", "listings", filter, effectiveModuleFilter, sort, q, page] as const;
  const { data, isFetching: loading } = useQuery({
    queryKey: listingsKey,
    queryFn: ({ signal }) =>
      apiGet<{
        items: AdminListingRow[];
        total: number;
        totalPages: number;
        counts: Record<string, number>;
        moduleCounts: Record<string, number>;
      }>(
        `/api/admin/listings?status=${filter}&module=${effectiveModuleFilter}&sort=${sort}&q=${encodeURIComponent(q)}&page=${page}&perPage=${PER_PAGE}`,
        { signal },
      ),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const fail = () => toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));

  const act = (row: AdminListingRow, action: string, reason?: string) => {
    setBusyId(row.id);
    fetch(`/api/admin/listings/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason }),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => act(row, action, reason));
          return null;
        }
        if (!res.ok) throw new Error("action failed");
        return res.json();
      })
      .then((d) => {
        if (!d) return;
        const status = (d as { status: string }).status;
        queryClient.setQueryData<{
          items: AdminListingRow[];
          total: number;
          totalPages: number;
        }>(listingsKey, (old) => {
          if (!old) return old;
          if (status === "DELETED") {
            return {
              ...old,
              items: old.items.filter((l) => l.id !== row.id),
              total: Math.max(0, old.total - 1),
            };
          }
          return {
            ...old,
            items: old.items.map((l) =>
              l.id === row.id ? { ...l, status } : l,
            ),
          };
        });
        void queryClient.invalidateQueries({
          queryKey: ["admin", "listings"],
        });
        toast.success(
          action === "delete"
            ? x("বিজ্ঞাপন মুছে ফেলা হয়েছে", "Listing deleted")
            : action === "hide"
              ? x("বিজ্ঞাপন লুকানো হয়েছে", "Listing hidden")
              : action === "unhide"
                ? x("বিজ্ঞাপন আবার দেখানো হচ্ছে", "Listing visible again")
                : x("প্রত্যাখ্যান করা হয়েছে", "Rejected"),
        );
      })
      .catch(fail)
      .finally(() => setBusyId(null));
  };

  const revertSold = (row: AdminListingRow, reason: string, blockBuyer: boolean) => {
    setBusyId(row.id);
    fetch(`/api/listings/${row.id}/revert-sold`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, blockBuyer }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("revert failed");
        setRevertRow(null);
        void queryClient.invalidateQueries({ queryKey: ["admin", "listings"] });
        toast.success(x("বিজ্ঞাপন আবার Active হয়েছে", "Listing is Active again"));
      })
      .catch(fail)
      .finally(() => setBusyId(null));
  };

  return (
    <div>
      <AdminTitle
        title={x("বিজ্ঞাপন", "Listings")}
        sub={x("সব বিজ্ঞাপন দেখুন ও ব্যবস্থা নিন", "View all listings and take action")}
      />

      {/* Compact sticky filter bar: search + status + module + sort
          in one row (wraps on small screens), stuck under the admin
          header (h-14, lg:h-16) while the list scrolls. */}
      <div className="sticky top-14 lg:top-16 z-20 bg-bg py-2 mb-3 border-b border-line">
        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setQ(qInput.trim());
              setPage(1);
            }}
            className="flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line basis-full sm:basis-auto sm:flex-1 min-w-0"
          >
            <Icon n="Search" s={18} c="text-muted" />
            <input
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder={x("Title, slug, ID, বিক্রেতা, email, phone", "Title, slug, ID, seller, email, phone")}
              aria-label={x("বিজ্ঞাপন খুঁজুন", "Search listings")}
              className="flex-1 bg-transparent outline-none min-w-0 text-[14px] placeholder:text-muted"
            />
          </form>
          <NativeSelect
            ariaLabel={x("অবস্থা অনুযায়ী", "Filter by status")}
            value={filter}
            onChange={(v) => {
              setFilter(v);
              setPage(1);
            }}
            className="flex-1 min-w-[132px] sm:flex-none sm:w-44"
            options={FILTERS.map(([k, label]) => ({
              value: k,
              label: `${x(label[0], label[1])}${data?.counts ? ` (${num(data.counts[k] ?? 0, lang)})` : ""}`,
            }))}
          />
          <NativeSelect
            ariaLabel={x("মডিউল অনুযায়ী", "Filter by module")}
            value={effectiveModuleFilter}
            onChange={(v) => {
              setModuleFilter(v);
              setPage(1);
            }}
            className="flex-1 min-w-[132px] sm:flex-none sm:w-44"
            options={moduleOptions.map(([k, label]) => ({
              value: k,
              label: `${x(label[0], label[1])}${data?.moduleCounts ? ` (${num(data.moduleCounts[k] ?? 0, lang)})` : ""}`,
            }))}
          />
          <NativeSelect
            ariaLabel={x("সাজান", "Sort listings")}
            value={sort}
            onChange={(v) => {
              setSort(v as ListingSort);
              setPage(1);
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
        <SkeletonList rows={5} avatar label={x("বিজ্ঞাপন লোড হচ্ছে", "Loading listings")} />
      ) : (
        <div className="grid gap-3">
          {items.map((l) => (
            <Card key={l.id} className="flex gap-3 items-center flex-wrap" onClick={(e) => openListingFromCard(e, l.slug)}>
              <ListingThumb coverUrl={l.coverUrl} module={l.module} title={l.title} author={l.author} />
              <div className="min-w-0 flex-1">
                <Link href={`/listing/${l.slug}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-[15px] truncate hover:underline block">
                  {l.title}
                </Link>
                <div className="flex flex-wrap items-center gap-x-1.5 text-[12px] text-muted">
                  {l.author && (
                    <>
                      <span>{l.author}</span>
                      <span aria-hidden>·</span>
                    </>
                  )}
                  <span>{x(l.areaBn, l.areaEn)}</span>
                  <span aria-hidden>·</span>
                  <span className="tabular-nums"><Money v={l.price} /></span>
                  <span aria-hidden>·</span>
                  <span>{l.sellerName}</span>
                </div>
                <div className="flex gap-1.5 mt-1">
                  {l.reportsCount > 0 && (
                    <Badge t="bad">
                      {x(`${num(l.reportsCount, lang)} রিপোর্ট`, `${l.reportsCount} reports`)}
                    </Badge>
                  )}
                  {l.status === "SOLD" && l.soldMarkedByBuyer && (
                    <Badge t="warn">
                      {x("ক্রেতা বিক্রি চিহ্নিত করেছেন", "Buyer marked sold")}
                    </Badge>
                  )}
                  {l.status === "SOLD" && l.soldRevertExpired && (
                    <Badge t="mute">
                      {x("ফেরানোর সময় শেষ", "Revert window passed")}
                    </Badge>
                  )}
                  {l.proposalsCount > 0 && (
                    <Badge t="mute">
                      {x(`${num(l.proposalsCount, lang)} প্রস্তাব`, `${l.proposalsCount} proposals`)}
                    </Badge>
                  )}
                </div>
              </div>
              <Status k={l.status.toLowerCase()} />
              <div
                className="flex gap-2 flex-wrap"
                onClick={(e) => e.stopPropagation()}
              >
                <Btn size="sm" v="secondary" icon="ExternalLink" onClick={() => openListing(l.slug)}>
                  {x("Product দেখুন", "View product")}
                </Btn>
                {l.status === "SOLD" ? (
                  <Btn size="sm" v="secondary" icon="RotateCcw" st={busyId === l.id || l.soldRevertExpired ? "disabled" : "default"} onClick={() => setRevertRow(l)}>
                    {x("বিক্রি ফিরিয়ে Active", "Revert sale")}
                  </Btn>
                ) : l.status === "HIDDEN" ? (
                  <Btn size="sm" v="secondary" st={busyId === l.id ? "disabled" : "default"} onClick={() => act(l, "unhide")}>
                    {x("দেখান", "Unhide")}
                  </Btn>
                ) : (
                  <Btn size="sm" v="secondary" st={busyId === l.id ? "disabled" : "default"} onClick={() => act(l, "hide")}>
                    {x("লুকান", "Hide")}
                  </Btn>
                )}
                {l.status === "REVIEW" && (
                  <Btn size="sm" v="secondary" onClick={() => { setRejectRow(l); setRejectReason(""); }}>
                    {x("প্রত্যাখ্যান", "Reject")}
                  </Btn>
                )}
                <Btn size="sm" v="danger" st={busyId === l.id ? "disabled" : "default"} onClick={() => setConfirmDelete(l)}>
                  {x("মুছুন", "Delete")}
                </Btn>
              </div>
            </Card>
          ))}
          {items.length === 0 && (
            <Card className="text-center py-10 text-muted">
              {x("কোনো বিজ্ঞাপন পাওয়া যায়নি", "No listings found")}
            </Card>
          )}
        </div>
      )}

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

      <div className="mt-4">
        <Badge t="mute" icon="Info">
          {x("অপসারণের কারণ অডিট লগে থাকবে", "Removal reasons are kept in the audit log")}
        </Badge>
      </div>

      {revertRow && (
        <RevertSoldModal
          title={revertRow.title}
          buyerMarkedSold={Boolean(revertRow.soldMarkedByBuyer)}
          acting={busyId === revertRow.id}
          onClose={() => setRevertRow(null)}
          onConfirm={(reason, blockBuyer) =>
            revertSold(revertRow, reason, blockBuyer)
          }
        />
      )}

      {confirmDelete && !totpRetry && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setConfirmDelete(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full max-w-md">
            <Modal
              onClose={() => setConfirmDelete(null)}
              closeLabel={x("বন্ধ", "Close")}
              title={x("বিজ্ঞাপন মুছে ফেলবেন?", "Delete this listing?")}
              foot={
                <>
                  <Btn v="ghost" onClick={() => setConfirmDelete(null)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn
                    v="danger"
                    onClick={() => {
                      act(confirmDelete, "delete");
                      setConfirmDelete(null);
                    }}
                  >
                    {x("মুছে ফেলুন", "Delete")}
                  </Btn>
                </>
              }
            >
              <p className="text-[14px] leading-relaxed">
                {confirmDelete.title}
                <br />
                {x("মোছা বিজ্ঞাপন আর ফেরত আসবে না।", "A deleted listing cannot be restored.")}
              </p>
            </Modal>
          </div>
        </div>
      )}

      {rejectRow && !totpRetry && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setRejectRow(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full max-w-md">
            <Modal
              onClose={() => setRejectRow(null)}
              closeLabel={x("বন্ধ", "Close")}
              title={x("প্রত্যাখ্যানের কারণ", "Reason for rejection")}
              foot={
                <>
                  <Btn v="ghost" onClick={() => setRejectRow(null)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn
                    v="danger"
                    onClick={() => {
                      act(rejectRow, "reject", rejectReason);
                      setRejectRow(null);
                    }}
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
