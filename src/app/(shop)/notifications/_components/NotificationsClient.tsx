// HatBodol — notifications, wired to the real database.
// GET /api/notifications, PATCH to mark one or all as read.

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useT2, useLang } from "@/lib/i18n";
import { Btn, Icon, Pagination } from "@/components/ui";
import { relativeTime, type ApiNotification } from "@/lib/shop";

const ICONS: Record<string, string> = {
  NEW_PROPOSAL: "Send",
  ACCEPTED: "Check",
  RESERVED: "Lock",
  REMINDER: "Clock",
  EXPIRED: "CalendarX",
  REPORT_UPDATE: "Flag",
  DONATION_VERIFIED: "Heart",
  LISTING_APPROVED: "BadgeCheck",
  LISTING_REJECTED: "X",
};

interface NotificationsResponse {
  items: ApiNotification[];
  total: number;
  unread: number;
  totalPages: number;
}

export default function NotificationsClient() {
  const x = useT2();
  const lang = useLang();
  const [items, setItems] = useState<ApiNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // setState only inside the fetch callbacks, guarded by `cancelled`.
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/notifications?page=${page}`)
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as NotificationsResponse;
        setItems(data.items);
        setUnread(data.unread);
        setTotal(data.total);
        setTotalPages(Math.max(1, data.totalPages));
        setLoading(false);
        setLoadError(false);
      })
      .catch(() => {
        if (cancelled) return;
        setItems([]);
        setTotal(0);
        setTotalPages(1);
        setLoading(false);
        setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  const markRead = (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnread((u) => Math.max(0, u - 1));
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => undefined);
  };

  const markAllRead = () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
    fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    }).catch(() => undefined);
  };

  return (
    <div className="container py-4 md:py-6">
      <div>
      <div className="pb-2 flex items-center justify-between">
        <h1 className="font-serif font-bold text-[24px] md:text-[28px]">
          {x("বিজ্ঞপ্তি", "Notifications")}
        </h1>
        {unread > 0 && (
          <Btn size="sm" v="ghost" onClick={markAllRead}>
            {x("সব পড়া হিসেবে চিহ্নিত করুন", "Mark all as read")}
          </Btn>
        )}
      </div>

      {loading ? (
        <p className="text-[14px] text-muted py-10 text-center">
          {x("লোড হচ্ছে", "Loading")}
        </p>
      ) : loadError ? (
        <div className="border border-dashed border-line rounded-lg p-10 text-center bg-surface">
          <div className="font-serif font-bold text-[17px]">
            {x("বিজ্ঞপ্তি লোড হয়নি", "Notifications did not load")}
          </div>
          <p className="text-[14px] text-muted">{x("আবার চেষ্টা করুন।", "Please try again.")}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="border border-dashed border-line rounded-lg p-10 text-center grid gap-2 justify-items-center bg-surface">
          <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
            <Icon n="Bell" s={24} />
          </span>
          <div className="font-serif font-bold text-[17px]">
            {x("কোনো বিজ্ঞপ্তি নেই", "No notifications")}
          </div>
          <p className="text-[14px] text-muted">
            {x("নতুন প্রস্তাব বা আপডেট এলে এখানে দেখা যাবে।", "New proposals and updates will appear here.")}
          </p>
        </div>
      ) : (
        <div className="bg-surface border-y md:border border-line md:rounded-lg overflow-hidden">
          {items.map((n) => {
            const inner = (
              <>
                <span className="w-9 h-9 rounded-full bg-surface2 grid place-items-center shrink-0">
                  <Icon n={ICONS[n.type] ?? "Bell"} s={18} />
                </span>
                <span className="flex-1 text-[14px]">
                  {x(n.titleBn, n.titleEn)}
                  <span className="block text-[12px] text-muted">
                    {relativeTime(n.createdAt, lang)}
                  </span>
                </span>
                {!n.isRead && (
                  <span className="w-2.5 h-2.5 rounded-full bg-accent mt-2" />
                )}
              </>
            );
            const cls =
              "w-full flex gap-3 px-4 py-3 border-b border-line last:border-0 items-start text-left hover:bg-surface2 cursor-pointer";
            return n.listingSlug ? (
              <Link
                key={n.id}
                href={`/listing/${n.listingSlug}`}
                onClick={() => markRead(n.id)}
                className={cls}
              >
                {inner}
              </Link>
            ) : (
              <button key={n.id} type="button" onClick={() => markRead(n.id)} className={cls}>
                {inner}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-4">
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          perPage={20}
          onChange={(p) => {
            setLoading(true);
            setPage(p);
          }}
        />
      </div>
      </div>
    </div>
  );
}
