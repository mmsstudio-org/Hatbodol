// HatBodol — admin listings, wired to the real database.
// Status filter + search, paginated. Hide / unhide / reject /
// delete, every action audit-logged on the server.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useT2, useLang, num } from "@/lib/i18n";
import {
  Badge,
  BookCover,
  Btn,
  Chip,
  Icon,
  Modal,
  Pagination,
  Status,
  Toast,
} from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";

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
}

const FILTERS: [string, [string, string]][] = [
  ["all", ["সব", "All"]],
  ["active", ["সক্রিয়", "Active"]],
  ["review", ["পর্যালোচনায়", "Review"]],
  ["reserved", ["রিজার্ভড", "Reserved"]],
  ["sold", ["বিক্রি", "Sold"]],
  ["hidden", ["লুকানো", "Hidden"]],
  ["rejected", ["প্রত্যাখ্যাত", "Rejected"]],
];

const PER_PAGE = 10;

export default function AdminListings() {
  const x = useT2();
  const lang = useLang();
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [filter, setFilter] = useState("all");
  const [items, setItems] = useState<AdminListingRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminListingRow | null>(null);
  const [rejectRow, setRejectRow] = useState<AdminListingRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  // Set when a delete / reject API answers needTwoFactor: the TOTP
  // modal opens and, after a correct code, retries the same action
  // once. Hide / unhide never need it.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/admin/listings?status=${filter}&q=${encodeURIComponent(q)}&page=${page}&perPage=${PER_PAGE}`,
    )
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as { items: AdminListingRow[]; total: number; totalPages: number };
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
  }, [q, filter, page]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const fail = () => setToast(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));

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
        if (status === "DELETED") {
          setItems((prev) => prev.filter((l) => l.id !== row.id));
          setTotal((t) => Math.max(0, t - 1));
        } else {
          setItems((prev) =>
            prev.map((l) => (l.id === row.id ? { ...l, status } : l)),
          );
        }
        setToast(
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

  return (
    <div>
      <AdminTitle
        title={x("বিজ্ঞাপন", "Listings")}
        sub={x("সব বিজ্ঞাপন দেখুন ও ব্যবস্থা নিন", "View all listings and take action")}
        actions={
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setLoading(true);
              setQ(qInput.trim());
              setPage(1);
            }}
            className="flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line w-full sm:w-72"
          >
            <Icon n="Search" s={18} c="text-muted" />
            <input
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder={x("বিজ্ঞাপন / বিক্রেতা খুঁজুন", "Search listing / seller")}
              className="flex-1 bg-transparent outline-none min-w-0 text-[14px] placeholder:text-muted"
            />
          </form>
        }
      />

      <div className="flex gap-2 flex-wrap mb-4">
        {FILTERS.map(([k, label]) => (
          <Chip
            key={k}
            on={filter === k}
            onClick={() => {
              setLoading(true);
              setFilter(k);
              setPage(1);
            }}
          >
            {x(label[0], label[1])}
          </Chip>
        ))}
      </div>

      {loading ? (
        <p className="text-[14px] text-muted py-6">{x("লোড হচ্ছে…", "Loading…")}</p>
      ) : (
        <div className="grid gap-3">
          {items.map((l) => (
            <Card key={l.id} className="flex gap-3 items-center flex-wrap">
              <div className="w-16 h-12 rounded overflow-hidden shrink-0">
                {l.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.coverUrl} alt={l.title} className="w-full h-full object-cover" />
                ) : (
                  <BookCover title={l.title} author={l.author} small />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <Link href={`/listing/${l.slug}`} target="_blank" className="font-semibold text-[15px] truncate hover:underline block">
                  {l.title}
                </Link>
                <div className="text-[12px] text-muted">
                  {l.author} · {x(l.areaBn, l.areaEn)} · ৳
                  {lang === "bn" ? num(l.price, "bn") : l.price} ·{" "}
                  {l.sellerName}
                </div>
                <div className="flex gap-1.5 mt-1">
                  {l.reportsCount > 0 && (
                    <Badge t="bad">
                      {x(`${l.reportsCount} রিপোর্ট`, `${l.reportsCount} reports`)}
                    </Badge>
                  )}
                  {l.proposalsCount > 0 && (
                    <Badge t="mute">
                      {x(`${l.proposalsCount} প্রস্তাব`, `${l.proposalsCount} proposals`)}
                    </Badge>
                  )}
                </div>
              </div>
              <Status k={l.status.toLowerCase()} />
              <div className="flex gap-2 flex-wrap">
                {l.status === "HIDDEN" ? (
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
            setLoading(true);
            setPage(p);
          }}
        />
      </div>

      <div className="mt-4">
        <Badge t="mute" icon="Info">
          {x("অপসারণের কারণ অডিট লগে থাকবে", "Removal reasons are kept in the audit log")}
        </Badge>
      </div>

      {confirmDelete && !totpRetry && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setConfirmDelete(null)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative w-full max-w-md">
            <Modal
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
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative w-full max-w-md">
            <Modal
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

      {toast && (
        <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
          <Toast>{toast}</Toast>
        </div>
      )}
    </div>
  );
}
