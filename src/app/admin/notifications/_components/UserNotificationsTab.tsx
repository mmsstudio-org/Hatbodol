"use client";

// HatBodol — admin view of one user's personal notifications:
// search a user, read their list, delete a row after confirming.
// Deleting is sensitive (TOTP window) and audit-logged by the API.

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  Avatar,
  Btn,
  Empty,
  Icon,
  Pagination,
  SkeletonList,
} from "@/components/ui";
import { num, useLang, useT2 } from "@/lib/i18n";
import { relativeTime, type ApiNotification } from "@/lib/shop";
import { AdminErrorState, Card } from "@/app/admin/_components/AdminUI";
import { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";

interface AdminUserRow {
  id: string;
  name: string | null;
  displayName: string | null;
  email: string | null;
  image: string | null;
  _count?: { notifications: number };
}

export default function UserNotificationsTab({
  onNeedTwoFactor,
}: {
  onNeedTwoFactor: (retry: () => void) => void;
}) {
  const x = useT2();
  const lang = useLang();
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<AdminUserRow[] | null>(null);
  const [usersFailed, setUsersFailed] = useState(false);
  const [selected, setSelected] = useState<AdminUserRow | null>(null);
  const [items, setItems] = useState<ApiNotification[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [listFailed, setListFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] =
    useState<ApiNotification | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Debounced user search; empty query lists recent users.
  useEffect(() => {
    let cancelled = false;
    const t = window.setTimeout(() => {
      fetch(
        `/api/admin/notifications/user-notifications?q=${encodeURIComponent(query.trim())}`,
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((d: { users?: AdminUserRow[] } | null) => {
          if (cancelled) return;
          if (d?.users) {
            setUsers(d.users);
            setUsersFailed(false);
          } else {
            setUsersFailed(true);
          }
        })
        .catch(() => {
          if (!cancelled) setUsersFailed(true);
        });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [query]);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    fetch(
      `/api/admin/notifications/user-notifications?userId=${encodeURIComponent(selected.id)}&page=${page}`,
    )
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          d: {
            items?: ApiNotification[];
            total?: number;
            totalPages?: number;
          } | null,
        ) => {
          if (cancelled) return;
          if (d?.items) {
            setItems(d.items);
            setTotal(d.total ?? 0);
            setTotalPages(Math.max(1, d.totalPages ?? 1));
            setListFailed(false);
          } else {
            setListFailed(true);
          }
        },
      )
      .catch(() => {
        if (!cancelled) setListFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [selected, page, refreshKey]);

  const deleteNotification = (notification: ApiNotification) => {
    setDeleting(true);
    fetch(
      `/api/admin/notifications/user-notifications?notificationId=${encodeURIComponent(notification.id)}`,
      { method: "DELETE" },
    )
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          onNeedTwoFactor(() => deleteNotification(notification));
          return;
        }
        if (!res.ok) throw new Error("delete failed");
        setConfirmDelete(null);
        toast.success(x("নোটিফিকেশন মোছা হয়েছে।", "Notification deleted."));
        setRefreshKey((k) => k + 1);
      })
      .catch(() =>
        toast.error(x("মোছা যায়নি। আবার চেষ্টা করুন।", "Could not delete. Try again.")),
      )
      .finally(() => setDeleting(false));
  };

  const displayName = (user: AdminUserRow) =>
    user.displayName || user.name || user.email || user.id;

  return (
    <div className="grid gap-4 lg:grid-cols-2 items-start">
      <Card className="grid gap-3 content-start">
        <label className="grid gap-1">
          <span className="text-[13px] font-medium">
            {x("ব্যবহারকারী খুঁজুন", "Search user")}
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={x("নাম, ইমেইল বা ফোন", "Name, email or phone")}
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </label>
        {users === null && !usersFailed ? (
          <SkeletonList rows={4} avatar label={x("ব্যবহারকারী লোড হচ্ছে", "Loading users")} />
        ) : usersFailed ? (
          <AdminErrorState onRetry={() => setQuery((q) => q)} />
        ) : users && users.length === 0 ? (
          <Empty
            icon="Users"
            title={x("কোনো ব্যবহারকারী পাওয়া যায়নি", "No user found")}
            text={x("অন্য নাম বা ইমেইল দিয়ে খুঁজুন।", "Try another name or email.")}
          />
        ) : (
          <div className="grid gap-1">
            {(users ?? []).map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => {
                  setSelected(user);
                  setPage(1);
                  setItems(null);
                }}
                className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left min-h-11 cursor-pointer ${
                  selected?.id === user.id
                    ? "border-accent bg-accent-s"
                    : "border-line hover:border-accent"
                }`}
              >
                <Avatar n={displayName(user)} s={36} img={user.image} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">
                    {displayName(user)}
                  </span>
                  {user.email && (
                    <span className="block truncate text-[12px] text-muted">
                      {user.email}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-[12px] text-muted">
                  {x(
                    `${num(user._count?.notifications ?? 0, lang)}টি`,
                    `${user._count?.notifications ?? 0}`,
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>

      <Card className="grid gap-3 content-start">
        {!selected ? (
          <Empty
            icon="Bell"
            title={x("একজন ব্যবহারকারী বাছুন", "Pick a user")}
            text={x(
              "বাঁদিক থেকে ব্যবহারকারী বাছলে তার ব্যক্তিগত নোটিফিকেশন এখানে দেখাবে।",
              "Pick a user on the left to see their personal notifications here.",
            )}
          />
        ) : items === null && !listFailed ? (
          <SkeletonList rows={5} avatar label={x("নোটিফিকেশন লোড হচ্ছে", "Loading notifications")} />
        ) : listFailed ? (
          <AdminErrorState onRetry={() => setRefreshKey((k) => k + 1)} />
        ) : items && items.length === 0 ? (
          <Empty
            icon="Bell"
            title={x("কোনো নোটিফিকেশন নেই", "No notifications")}
            text={x(
              "এই ব্যবহারকারীর কোনো ব্যক্তিগত নোটিফিকেশন নেই।",
              "This user has no personal notifications.",
            )}
          />
        ) : (
          <>
            <b className="text-[14px]">
              {displayName(selected)} ·{" "}
              {x(`${num(total, lang)}টি নোটিফিকেশন`, `${total} notifications`)}
            </b>
            <div className="grid gap-1">
              {(items ?? []).map((n) => (
                <div
                  key={n.id}
                  className="flex items-start gap-2.5 rounded-lg border border-line px-3 py-2"
                >
                  <span className="w-9 h-9 rounded-full bg-surface2 grid place-items-center shrink-0">
                    <Icon n="Bell" s={17} />
                  </span>
                  <span className="min-w-0 flex-1 text-[14px]">
                    {x(n.titleBn, n.titleEn)}
                    {(n.bodyBn || n.bodyEn) && (
                      <span className="block text-[12.5px] text-muted">
                        {x(n.bodyBn ?? "", n.bodyEn ?? "")}
                      </span>
                    )}
                    <span className="block text-[12px] text-muted">
                      {n.type} · {relativeTime(n.createdAt, lang)}
                      {n.isRead
                        ? x(" · পড়া", " · read")
                        : x(" · অপঠিত", " · unread")}
                    </span>
                  </span>
                  <Btn
                    size="sm"
                    v="ghost"
                    icon="Trash2"
                    onClick={() => setConfirmDelete(n)}
                  >
                    {x("মুছুন", "Delete")}
                  </Btn>
                </div>
              ))}
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              total={total}
              perPage={20}
              onChange={setPage}
            />
          </>
        )}
      </Card>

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
              {x("নোটিফিকেশন মুছবেন?", "Delete this notification?")}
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
                onClick={() => deleteNotification(confirmDelete)}
              >
                {deleting ? x("মোছা হচ্ছে", "Deleting") : x("মুছুন", "Delete")}
              </Btn>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
