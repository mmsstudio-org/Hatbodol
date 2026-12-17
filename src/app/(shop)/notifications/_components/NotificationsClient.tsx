// HatBadal — notifications, wired to the real database.
// Tabs: All / Personal / System (?tab=). System notices from the
// admin panel show pinned first in All and System; opening one
// marks it read for this user. PATCH marks one or all as read.

"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend, isUnauthorized } from "@/lib/api";
import SignInRequired from "@/components/auth/SignInRequired";
import { useSession } from "next-auth/react";
import { useT2, useLang } from "@/lib/i18n";
import { Badge, Btn, Empty, Icon, LinkBtn, Pagination, SkeletonList } from "@/components/ui";
import type { SystemNoticeDto } from "@/lib/system-notices";
import { num } from "@/lib/i18n";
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

type Tab = "all" | "personal" | "system";

interface NotificationsResponse {
  tab: Tab;
  items: ApiNotification[];
  total: number;
  unread: number;
  personalUnread: number;
  notices: SystemNoticeDto[];
  noticeTotal: number;
  noticeUnread: number;
  totalPages: number;
}

export default function NotificationsClient() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const { status: sessionStatus } = useSession();

  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window === "undefined") return "all";
    const param = new URLSearchParams(window.location.search).get("tab");
    return param === "personal" || param === "system" ? param : "all";
  });

  const selectTab = (next: Tab) => {
    setTab(next);
    setPage(1);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url.toString());
  };

  const {
    data,
    isFetching: loading,
    isError: loadError,
    error: loadErr,
    refetch,
  } = useQuery({
    queryKey: ["notifications", tab, page],
    queryFn: () =>
      apiGet<NotificationsResponse>(
        `/api/notifications?tab=${tab}&page=${page}`,
      ),
    enabled: sessionStatus === "authenticated",
  });
  const items = data?.items ?? [];
  const notices = data?.notices ?? [];
  const unread = data?.unread ?? 0;
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const markReadMutation = useMutation({
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications", "unread"] });
    },
    mutationFn: (body: { id?: string; noticeId?: string; all?: boolean }) =>
      apiSend("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).catch(() => null),
  });

  const markRead = (id: string) => {
    // Optimistic local update, same as before; the PATCH is fire-and-forget.
    queryClient.setQueryData<NotificationsResponse>(
      ["notifications", tab, page],
      (old) =>
        old
          ? {
              ...old,
              items: old.items.map((n) =>
                n.id === id ? { ...n, isRead: true } : n,
              ),
              unread: Math.max(0, old.unread - 1),
            }
          : old,
    );
    markReadMutation.mutate({ id });
  };

  const markAllRead = () => {
    queryClient.setQueryData<NotificationsResponse>(
      ["notifications", tab, page],
      (old) =>
        old
          ? {
              ...old,
              items: old.items.map((n) => ({ ...n, isRead: true })),
              notices: old.notices.map((n) => ({ ...n, isRead: true })),
              unread: 0,
            }
          : old,
    );
    markReadMutation.mutate({ all: true });
  };

  const markNoticeRead = (id: string) => {
    queryClient.setQueryData<NotificationsResponse>(
      ["notifications", tab, page],
      (old) =>
        old
          ? {
              ...old,
              notices: old.notices.map((n) =>
                n.id === id ? { ...n, isRead: true } : n,
              ),
              unread: Math.max(0, old.unread - 1),
            }
          : old,
    );
    markReadMutation.mutate({ noticeId: id });
  };

  const tabs: { id: Tab; bn: string; en: string }[] = [
    { id: "all", bn: "সব", en: "All" },
    { id: "personal", bn: "ব্যক্তিগত", en: "Personal" },
    { id: "system", bn: "সিস্টেম", en: "System" },
  ];

  if (sessionStatus === "unauthenticated" || (loadError && isUnauthorized(loadErr))) {
    return (
      <div className="container py-10">
        <SignInRequired
          nextPath="/notifications"
          icon="Bell"
          text={[
            "বিজ্ঞপ্তি দেখতে সাইন ইন করা থাকতে হবে।",
            "You need to be signed in to see your notifications.",
          ]}
        />
      </div>
    );
  }

  return (
    <div className="container py-4 md:py-6">
      <div>
      <div className="pb-2 flex items-center justify-between">
        <h1 className="font-serif font-bold text-[24px] md:text-[28px]">
          {x("বিজ্ঞপ্তি", "Notifications")}
        </h1>
        <span className="flex items-center gap-1.5">
          <Btn
            size="sm"
            v="ghost"
            st={unread > 0 ? "default" : "disabled"}
            onClick={markAllRead}
          >
            {x("সব পড়া হিসেবে চিহ্নিত করুন", "Mark all as read")}
            {unread > 0 ? ` (${num(unread, lang)})` : ""}
          </Btn>
          <Link
            href="/settings"
            aria-label={x("বিজ্ঞপ্তি ও পুশ সেটিংস", "Notification and push settings")}
            title={x("বিজ্ঞপ্তি ও পুশ সেটিংস", "Notification and push settings")}
            className="w-11 h-11 grid place-items-center rounded-[6px] hover:bg-surface2 text-muted hover:text-accent"
          >
            <Icon n="BellRing" s={20} />
          </Link>
        </span>
      </div>

      <nav
        aria-label={x("বিজ্ঞপ্তির ধরন", "Notification type")}
        className="mb-3 flex flex-wrap gap-1.5"
      >
        {tabs.map((entry) => {
          const active = tab === entry.id;
          const count =
            entry.id === "system"
              ? (data?.noticeUnread ?? 0)
              : entry.id === "personal"
                ? (data?.personalUnread ?? 0)
                : unread;
          return (
            <button
              key={entry.id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => selectTab(entry.id)}
              className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13.5px] cursor-pointer ${
                active
                  ? "border-accent bg-accent font-semibold text-accent-c"
                  : "border-line bg-surface font-medium hover:border-accent"
              }`}
            >
              {x(entry.bn, entry.en)}
              {count > 0 && (
                <span className="text-[11.5px] opacity-80">
                  {num(count, lang)}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {loading ? (
        <SkeletonList
          rows={5}
          avatar
          label={x("বিজ্ঞপ্তি লোড হচ্ছে", "Loading notifications")}
        />
      ) : loadError && isUnauthorized(loadErr) ? (
        <SignInRequired
          nextPath="/notifications"
          icon="Bell"
          text={[
            "বিজ্ঞপ্তি দেখতে সাইন ইন করা থাকতে হবে।",
            "You need to be signed in to see your notifications.",
          ]}
        />
      ) : loadError ? (
        <Empty
          icon="TriangleAlert"
          title={x("বিজ্ঞপ্তি লোড হয়নি", "Notifications did not load")}
          text={x("আবার চেষ্টা করুন।", "Please try again.")}
          action={
            <Btn size="sm" v="secondary" onClick={() => void refetch()}>
              {x("আবার চেষ্টা", "Retry")}
            </Btn>
          }
        />
      ) : items.length === 0 && notices.length === 0 ? (
        <Empty
          icon="Bell"
          title={x("কোনো বিজ্ঞপ্তি নেই", "No notifications")}
          text={x(
            "নতুন প্রস্তাব বা আপডেট এলে এখানে দেখা যাবে। পুশ বিজ্ঞপ্তি চালু থাকলে সঙ্গে সঙ্গে জানতে পারবেন।",
            "New proposals and updates will appear here. Turn on push notifications to hear about them right away.",
          )}
          action={
            <span className="flex flex-wrap justify-center gap-2">
              <LinkBtn href="/settings" icon="BellRing">
                {x("পুশ বিজ্ঞপ্তি চালু করুন", "Turn on push notifications")}
              </LinkBtn>
              <LinkBtn href="/listings" v="secondary" icon="BookOpen">
                {x("বই দেখুন", "Browse books")}
              </LinkBtn>
            </span>
          }
        />
      ) : (
        <div className="bg-surface border-y md:border border-line md:rounded-lg overflow-hidden">
          {notices.map((notice) => {
            const inner = (
              <>
                <span className="w-9 h-9 rounded-full bg-accent-s grid place-items-center shrink-0 text-accent">
                  <Icon n="BellRing" s={18} />
                </span>
                <span className="flex-1 text-[14px] min-w-0">
                  <span className="flex items-center gap-2 flex-wrap">
                    <b>{x(notice.titleBn, notice.titleEn)}</b>
                    {notice.pinned && (
                      <Badge t="acc" icon="Bookmark">
                        {x("পিন করা", "Pinned")}
                      </Badge>
                    )}
                    <Badge t="info">{x("সিস্টেম", "System")}</Badge>
                  </span>
                  <span className="block text-[13px] text-muted whitespace-pre-wrap">
                    {x(notice.bodyBn, notice.bodyEn)}
                  </span>
                  <span className="block text-[12px] text-muted">
                    {relativeTime(notice.createdAt, lang)}
                  </span>
                </span>
                {!notice.isRead && (
                  <span className="w-2.5 h-2.5 rounded-full bg-accent mt-2 shrink-0" />
                )}
              </>
            );
            const cls =
              "w-full flex gap-3 px-4 py-3 border-b border-line last:border-0 items-start text-left hover:bg-surface2 cursor-pointer";
            if (!notice.link) {
              return (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => markNoticeRead(notice.id)}
                  className={cls}
                >
                  {inner}
                </button>
              );
            }
            return notice.link.startsWith("/") ? (
              <Link
                key={notice.id}
                href={notice.link}
                onClick={() => markNoticeRead(notice.id)}
                className={cls}
              >
                {inner}
              </Link>
            ) : (
              <a
                key={notice.id}
                href={notice.link}
                target="_blank"
                rel="noreferrer"
                onClick={() => markNoticeRead(notice.id)}
                className={cls}
              >
                {inner}
              </a>
            );
          })}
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
            setPage(p);
          }}
        />
      </div>
      </div>
    </div>
  );
}
