"use client";

// HatBodol — admin notifications panel (/admin/notifications).
// Tabs: Send notice / History / User notifications, kept in the
// ?tab= URL param. Default is History when notices exist, Send
// otherwise. Publishing, editing, deleting and unpinning are
// sensitive actions: a 403 needTwoFactor opens the TOTP modal
// and retries the same action. Permission admin.notifications,
// enforced by the APIs; a caller without it sees the no-access
// card.

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  Badge,
  Btn,
  Empty,
  Icon,
  SkeletonList,
} from "@/components/ui";
import { num, useLang, useT2 } from "@/lib/i18n";
import {
  AdminErrorState,
  AdminTitle,
  Card,
  formatAdminDateTime,
} from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import {
  NOTICE_AUDIENCE_LABELS,
  noticeExpiryDaysLeft,
  type NoticeInput,
} from "@/lib/system-notices-shared";
import type { SystemNoticeDto } from "@/lib/system-notices";
import NoticeForm, { EMPTY_NOTICE_FORM } from "./NoticeForm";
import PushStatusCard from "./PushStatusCard";
import MarqueeCard from "./MarqueeCard";
import UserNotificationsTab from "./UserNotificationsTab";

type Tab = "send" | "history" | "users";

const TABS: { id: Tab; bn: string; en: string; icon: string }[] = [
  { id: "send", bn: "নোটিশ পাঠান", en: "Send notice", icon: "Send" },
  { id: "history", bn: "ইতিহাস", en: "History", icon: "ScrollText" },
  {
    id: "users",
    bn: "ব্যবহারকারীর নোটিফিকেশন",
    en: "User notifications",
    icon: "Users",
  },
];

export default function AdminNotifications() {
  const x = useT2();
  const lang = useLang();
  const [tab, setTab] = useState<Tab | null>(null);
  const [notices, setNotices] = useState<SystemNoticeDto[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [editing, setEditing] = useState<SystemNoticeDto | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] =
    useState<SystemNoticeDto | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/notifications")
      .then(async (res) => {
        if (res.status === 403) {
          if (!cancelled) setForbidden(true);
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((d: { items?: SystemNoticeDto[] } | null) => {
        if (cancelled) return;
        if (d?.items) {
          setNotices(d.items);
          setLoadFailed(false);
          setTab((current) => {
            if (current) return current;
            const param = new URLSearchParams(window.location.search).get(
              "tab",
            );
            if (param === "send" || param === "history" || param === "users") {
              return param;
            }
            return d.items && d.items.length > 0 ? "history" : "send";
          });
        } else if (!forbidden) {
          setLoadFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
    // forbidden is read for the error branch only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const selectTab = (next: Tab) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(null, "", url.toString());
  };

  const publish = (input: NoticeInput) => {
    setPublishing(true);
    fetch("/api/admin/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => publish(input));
          return;
        }
        const d = (await res.json().catch(() => null)) as {
          error?: string;
          push?: { sent: number; error: string | null } | null;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "publish failed");
        setFormKey((k) => k + 1);
        setRefreshKey((k) => k + 1);
        selectTab("history");
        if (input.sendPush && d?.push) {
          toast.success(
            d.push.error
              ? x(
                  "নোটিশ প্রকাশ হয়েছে, কিন্তু পুশ যায়নি। ইতিহাসে কারণ দেখুন।",
                  "Notice published, but push did not go out. See History for why.",
                )
              : x(
                  `নোটিশ প্রকাশ ও পুশ পাঠানো হয়েছে (${num(d.push.sent, lang)}টি ডিভাইস)।`,
                  `Notice published and push sent (${d.push.sent} devices).`,
                ),
          );
        } else {
          toast.success(x("নোটিশ প্রকাশ হয়েছে।", "Notice published."));
        }
      })
      .catch((e: unknown) =>
        toast.error(
          e instanceof Error
            ? e.message
            : x("প্রকাশ করা যায়নি।", "Could not publish."),
        ),
      )
      .finally(() => setPublishing(false));
  };

  const saveEdit = (notice: SystemNoticeDto, input: NoticeInput) => {
    setSavingEdit(true);
    fetch(`/api/admin/notifications/${notice.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => saveEdit(notice, input));
          return;
        }
        const d = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (!res.ok) throw new Error(d?.error ?? "edit failed");
        setEditing(null);
        setRefreshKey((k) => k + 1);
        toast.success(x("নোটিশ হালনাগাদ হয়েছে।", "Notice updated."));
      })
      .catch((e: unknown) =>
        toast.error(
          e instanceof Error ? e.message : x("হালনাগাদ হয়নি।", "Update failed."),
        ),
      )
      .finally(() => setSavingEdit(false));
  };

  const togglePin = (notice: SystemNoticeDto) => {
    fetch(`/api/admin/notifications/${notice.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinned: !notice.pinned }),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => togglePin(notice));
          return;
        }
        if (!res.ok) throw new Error("pin failed");
        setRefreshKey((k) => k + 1);
        toast.success(
          notice.pinned
            ? x("পিন সরানো হয়েছে।", "Unpinned.")
            : x("পিন করা হয়েছে।", "Pinned."),
        );
      })
      .catch(() => toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again.")));
  };

  const deleteNotice = (notice: SystemNoticeDto) => {
    setDeleting(true);
    fetch(`/api/admin/notifications/${notice.id}`, { method: "DELETE" })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => deleteNotice(notice));
          return;
        }
        if (!res.ok) throw new Error("delete failed");
        setConfirmDelete(null);
        setRefreshKey((k) => k + 1);
        toast.success(x("নোটিশ মোছা হয়েছে।", "Notice deleted."));
      })
      .catch(() => toast.error(x("মোছা যায়নি।", "Could not delete.")))
      .finally(() => setDeleting(false));
  };

  if (forbidden) {
    return (
      <Card className="text-center py-12 grid gap-2 justify-items-center">
        <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
          <Icon n="Lock" s={24} />
        </span>
        <div className="font-serif font-bold text-[17px]">
          {x("প্রবেশাধিকার নেই", "No access")}
        </div>
        <p className="text-[14px] text-muted">
          {x(
            "নোটিফিকেশন প্যানেলের জন্য admin.notifications অনুমতি লাগবে।",
            "The notifications panel needs the admin.notifications permission.",
          )}
        </p>
      </Card>
    );
  }

  return (
    <div>
      <AdminTitle
        title={x("নোটিফিকেশন", "Notifications")}
        sub={x(
          "সিস্টেম নোটিশ পাঠান, ইতিহাস দেখুন, ব্যবহারকারীর নোটিফিকেশন দেখুন",
          "Send system notices, see history, inspect user notifications",
        )}
      />

      <nav
        aria-label={x("নোটিফিকেশন বিভাগ", "Notification sections")}
        className="mb-4 flex flex-wrap gap-1.5"
      >
        {TABS.map((entry) => {
          const active = tab === entry.id;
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
              <Icon n={entry.icon} s={15} />
              {x(entry.bn, entry.en)}
            </button>
          );
        })}
      </nav>

      {notices === null && !loadFailed ? (
        <SkeletonList
          rows={5}
          avatar
          label={x("নোটিফিকেশন লোড হচ্ছে", "Loading notifications")}
        />
      ) : loadFailed ? (
        <AdminErrorState onRetry={() => setRefreshKey((k) => k + 1)} />
      ) : tab === "send" ? (
        <div className="grid gap-4 lg:grid-cols-2 items-start">
          <Card className="grid gap-3 content-start">
            <b>{x("নতুন সিস্টেম নোটিশ", "New system notice")}</b>
            <NoticeForm
              key={formKey}
              initial={EMPTY_NOTICE_FORM}
              showPushToggle
              submitLabel={x("নোটিশ প্রকাশ করুন", "Publish notice")}
              submitting={publishing}
              onSubmit={publish}
            />
          </Card>
          <div className="grid gap-4 content-start">
            <Card className="grid gap-3 content-start">
              <b>{x("উপরের Marquee notice", "Top marquee notice")}</b>
              <MarqueeCard onNeedTwoFactor={(retry) => setTotpRetry(() => retry)} />
            </Card>
            <Card className="grid gap-3 content-start">
              <b>{x("পুশের অবস্থা", "Push status")}</b>
              <PushStatusCard />
            </Card>
          </div>
        </div>
      ) : tab === "users" ? (
        <UserNotificationsTab
          onNeedTwoFactor={(retry) => setTotpRetry(() => retry)}
        />
      ) : notices && notices.length === 0 ? (
        <Empty
          icon="BellRing"
          title={x("এখনো কোনো নোটিশ নেই", "No notices yet")}
          text={x(
            "প্রথম সিস্টেম নোটিশ পাঠালে তা এখানে ইতিহাসে থাকবে।",
            "Publish the first system notice and it will appear here.",
          )}
          action={
            <Btn size="sm" icon="Send" onClick={() => selectTab("send")}>
              {x("নোটিশ পাঠান", "Send notice")}
            </Btn>
          }
        />
      ) : (
        <div className="columns-1 md:columns-2 gap-5">
          {(notices ?? []).map((notice) => (
            <div key={notice.id} className="break-inside-avoid mb-5">
              <Card className="grid gap-2 content-start">
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <b className="min-w-0">{x(notice.titleBn, notice.titleEn)}</b>
                  <span className="flex gap-1.5 flex-wrap">
                    {notice.pinned && (
                      <Badge t="ok" icon="Bookmark">
                        {x("পিন করা", "Pinned")}
                      </Badge>
                    )}
                    {notice.expired ? (
                      <Badge t="bad" icon="Clock">
                        {x("মেয়াদ শেষ", "Expired")}
                      </Badge>
                    ) : notice.expiresAt ? (
                      <Badge t="warn" icon="Clock">
                        {x(
                          `মেয়াদ ${formatAdminDateTime(notice.expiresAt, lang)}`,
                          `Expires ${formatAdminDateTime(notice.expiresAt, lang)}`,
                        )}
                      </Badge>
                    ) : null}
                    <Badge t="info" icon="Users">
                      {x(
                        NOTICE_AUDIENCE_LABELS[notice.audience][0],
                        NOTICE_AUDIENCE_LABELS[notice.audience][1],
                      )}
                    </Badge>
                  </span>
                </div>
                <p className="text-[14px] text-muted whitespace-pre-wrap">
                  {x(notice.bodyBn, notice.bodyEn)}
                </p>
                {notice.link && (
                  <p className="text-[12.5px] text-accent break-all">
                    {notice.link}
                  </p>
                )}
                <p className="text-[12.5px] text-muted">
                  {formatAdminDateTime(notice.createdAt, lang)} ·{" "}
                  {x(
                    `পড়েছেন ${num(notice.readCount, lang)} জন`,
                    `Read by ${notice.readCount}`,
                  )}
                </p>
                {notice.pushSentAt && (
                  <p className="text-[12.5px] text-muted">
                    {notice.pushError
                      ? x(
                          `পুশ যায়নি: ${notice.pushError}`,
                          `Push not sent: ${notice.pushError}`,
                        )
                      : x(
                          `পুশ পাঠানো হয়েছে ${formatAdminDateTime(notice.pushSentAt, lang)} · ${num(notice.pushDeviceCount ?? 0, lang)}টি ডিভাইস`,
                          `Push sent ${formatAdminDateTime(notice.pushSentAt, lang)} · ${notice.pushDeviceCount ?? 0} devices`,
                        )}
                  </p>
                )}
                <div className="flex gap-2 flex-wrap">
                  <Btn size="sm" v="secondary" icon="Pencil" onClick={() => setEditing(notice)}>
                    {x("সম্পাদনা", "Edit")}
                  </Btn>
                  <Btn
                    size="sm"
                    v="secondary"
                    icon="Bookmark"
                    onClick={() => togglePin(notice)}
                  >
                    {notice.pinned
                      ? x("পিন সরান", "Unpin")
                      : x("পিন করুন", "Pin")}
                  </Btn>
                  <Btn
                    size="sm"
                    v="ghost"
                    icon="Trash2"
                    onClick={() => setConfirmDelete(notice)}
                  >
                    {x("মুছুন", "Delete")}
                  </Btn>
                </div>
              </Card>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="overlay-enter fixed inset-0 z-50 flex items-end md:items-center justify-center">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setEditing(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="panel-enter relative w-full md:w-auto md:min-w-[640px] max-h-[92dvh] overflow-y-auto bg-surface border border-line rounded-t-2xl md:rounded-xl shadow-xl p-5 grid gap-3">
            <b className="font-serif text-[17px] flex items-center gap-2">
              <Icon n="Pencil" s={18} />
              {x("নোটিশ সম্পাদনা", "Edit notice")}
            </b>
            <NoticeForm
              key={editing.id}
              initial={{
                titleBn: editing.titleBn,
                titleEn: editing.titleEn,
                bodyBn: editing.bodyBn,
                bodyEn: editing.bodyEn,
                link: editing.link ?? "",
                audience: editing.audience,
                pinned: editing.pinned,
                expiryDays:
                  noticeExpiryDaysLeft(editing.expiresAt)?.toString() ?? "",
              }}
              showPushToggle={false}
              submitLabel={x("সংরক্ষণ করুন", "Save changes")}
              submitting={savingEdit}
              onSubmit={(input) => saveEdit(editing, input)}
            />
            <Btn v="secondary" onClick={() => setEditing(null)}>
              {x("বাতিল", "Cancel")}
            </Btn>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="overlay-enter fixed inset-0 z-50 flex items-end md:items-center justify-center">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setConfirmDelete(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="panel-enter relative w-full md:w-auto md:max-w-md bg-surface border border-line rounded-t-2xl md:rounded-xl shadow-xl p-5 grid gap-3">
            <b className="font-serif text-[17px] flex items-center gap-2">
              <Icon n="Trash2" s={18} />
              {x("নোটিশ মুছবেন?", "Delete this notice?")}
            </b>
            <p className="text-[14px] text-muted">
              {x(confirmDelete.titleBn, confirmDelete.titleEn)}
            </p>
            <div className="flex gap-2">
              <Btn full v="secondary" onClick={() => setConfirmDelete(null)}>
                {x("বাতিল", "Cancel")}
              </Btn>
              <Btn
                full
                v="danger"
                st={deleting ? "disabled" : "default"}
                onClick={() => deleteNotice(confirmDelete)}
              >
                {deleting ? x("মোছা হচ্ছে", "Deleting") : x("মুছুন", "Delete")}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {totpRetry && (
        <TotpConfirmModal
          title={x("আগে যাচাই করুন", "Verify first")}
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
