// HatBodol — user management, wired to the real database.
// GET /api/admin/users (search, filter, paginated). Each row links
// to the public profile, shows the post count, and can expand to
// list that user's posts with a Hide button. Role change and phone
// verify / remove are Super Admin only; suspend / restore is Admin+.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useT2, useLang, num } from "@/lib/i18n";
import {
  Avatar,
  Badge,
  Btn,
  Chip,
  Icon,
  NativeSelect,
  Pagination,
  Toast,
  Verif,
} from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import PhoneVerificationToggle from "./PhoneVerificationToggle";

interface AdminUserRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  phoneVerified: boolean;
  role: string;
  verificationLevel: string;
  confirmedDeals: number;
  suspended: boolean;
  createdAt: string;
  areaBn: string | null;
  areaEn: string | null;
  postsCount: number;
  proposalsCount: number;
}

interface UserPostRow {
  id: string;
  slug: string;
  title: string;
  price: number;
  status: string;
  createdAt: string;
  areaBn: string;
  areaEn: string;
  coverUrl: string | null;
}

const FILTERS: [string, [string, string]][] = [
  ["all", ["সব", "All"]],
  ["l0", ["স্তর ০", "L0"]],
  ["l1", ["স্তর ১", "L1"]],
  ["l2", ["স্তর ২", "L2"]],
  ["suspended", ["বন্ধ", "Suspended"]],
  ["admin", ["অ্যাডমিন", "Admins"]],
];

const PER_PAGE = 10;

const ROLE_LABELS: Record<string, [string, string]> = {
  USER: ["ব্যবহারকারী", "User"],
  ADMIN: ["অ্যাডমিন", "Admin"],
  SUPER_ADMIN: ["সুপার অ্যাডমিন", "Super Admin"],
};

export default function AdminUsers() {
  const x = useT2();
  const lang = useLang();
  const { data: session } = useSession();
  const isSuperAdmin =
    (session?.user as { role?: string } | undefined)?.role === "SUPER_ADMIN";
  const [items, setItems] = useState<AdminUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  // Set when the phone-remove API answers needTwoFactor: the TOTP
  // modal opens and, after a correct code, retries the same remove
  // once. Phone verify (PATCH) never needs it.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [posts, setPosts] = useState<UserPostRow[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(
      `/api/admin/users?q=${encodeURIComponent(q)}&filter=${filter}&page=${page}&perPage=${PER_PAGE}`,
    )
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        if (cancelled) return;
        const data = d as { items: AdminUserRow[]; total: number; totalPages: number };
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
  }, [q, filter, page, refreshKey]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const reload = () => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  };

  const fail = () => setToast(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));

  const patchUser = (id: string, body: Record<string, unknown>, okMsg: string) => {
    setBusyId(id);
    fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then((res) => {
        if (!res.ok) throw new Error("patch failed");
        setToast(okMsg);
        reload();
      })
      .catch(fail)
      .finally(() => setBusyId(null));
  };

  const toggleSuspend = (u: AdminUserRow) =>
    patchUser(
      u.id,
      u.suspended
        ? { action: "restore" }
        : { action: "suspend", reason: "suspended by admin" },
      u.suspended ? x("পুনরুদ্ধার করা হয়েছে", "Restored") : x("বন্ধ করা হয়েছে", "Suspended"),
    );

  const changeRole = (u: AdminUserRow, role: string) =>
    patchUser(u.id, { action: "role", role }, x("ভূমিকা বদলানো হয়েছে", "Role changed"));

  const phoneAction = (u: AdminUserRow, method: "PATCH" | "DELETE") => {
    setBusyId(u.id);
    fetch(`/api/admin/users/${u.id}/phone`, {
      method,
      ...(method === "PATCH"
        ? {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ verified: true }),
          }
        : {}),
    })
      .then(async (res) => {
        if (method === "DELETE" && (await responseNeedsTotp(res))) {
          setTotpRetry(() => () => phoneAction(u, "DELETE"));
          return;
        }
        if (!res.ok) throw new Error("phone action failed");
        setToast(
          method === "PATCH"
            ? x("ফোন যাচাই হয়েছে", "Phone verified")
            : x("ফোন সরানো হয়েছে", "Phone removed"),
        );
        reload();
      })
      .catch(fail)
      .finally(() => setBusyId(null));
  };

  const togglePosts = (u: AdminUserRow) => {
    if (expandedId === u.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(u.id);
    setPosts([]);
    setPostsLoading(true);
    fetch(`/api/admin/users/${u.id}/listings?page=1&perPage=10`)
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((d) => {
        setPosts((d as { items: UserPostRow[] }).items);
        setPostsLoading(false);
      })
      .catch(() => setPostsLoading(false));
  };

  const hidePost = (userId: string, listingId: string) => {
    setBusyId(listingId);
    fetch(`/api/admin/users/${userId}/listings/${listingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "hide" }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("hide failed");
        setToast(x("বিজ্ঞাপন লুকানো হয়েছে", "Listing hidden"));
        setPosts((prev) =>
          prev.map((p) => (p.id === listingId ? { ...p, status: "HIDDEN" } : p)),
        );
      })
      .catch(fail)
      .finally(() => setBusyId(null));
  };

  const levelOf = (v: string): 0 | 1 | 2 =>
    v === "L2" ? 2 : v === "L1" ? 1 : 0;

  return (
    <div>
      <AdminTitle
        title={x("ব্যবহারকারী ব্যবস্থাপনা", "User Management")}
        sub={x("বিশ্বস্ততা, ভূমিকা ও অ্যাকাউন্ট নিয়ন্ত্রণ", "Trust, roles and account controls")}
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
              placeholder={x("নাম / ইমেইল / ফোন খুঁজুন", "Search name / email / phone")}
              className="flex-1 bg-transparent outline-none min-w-0 text-[14px] placeholder:text-muted"
            />
          </form>
        }
      />

      <PhoneVerificationToggle />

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
          {items.map((u) => (
            <Card key={u.id} className="grid gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <Avatar n={u.name} s={40} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold flex items-center gap-2 flex-wrap">
                    <Link href={`/user/${u.id}`} className="hover:underline">
                      {u.name}
                    </Link>
                    {u.suspended && <Badge t="bad">{x("বন্ধ", "Suspended")}</Badge>}
                    {u.phone && (
                      <Badge t={u.phoneVerified ? "ok" : "warn"}>
                        {u.phoneVerified ? x("ফোন যাচাইকৃত", "Phone verified") : x("ফোন যাচাই হয়নি", "Phone unverified")}
                      </Badge>
                    )}
                  </div>
                  <div className="text-[12px] text-muted">
                    {u.email ?? ""}
                    {u.areaBn ? ` · ${x(u.areaBn, u.areaEn ?? "")}` : ""} ·{" "}
                    {lang === "bn" ? num(u.confirmedDeals, "bn") : u.confirmedDeals}{" "}
                    {x("লেনদেন", "deals")} ·{" "}
                    {lang === "bn" ? num(u.postsCount, "bn") : u.postsCount}{" "}
                    {x("পোস্ট", "posts")}
                  </div>
                </div>
                <Verif lv={levelOf(u.verificationLevel)} />
                {isSuperAdmin ? (
                  <NativeSelect
                    value={u.role}
                    onChange={(v) => changeRole(u, v)}
                    ariaLabel={x("ভূমিকা", "Role")}
                    options={(["USER", "ADMIN", "SUPER_ADMIN"] as const).map((r) => ({
                      value: r,
                      label: x(ROLE_LABELS[r][0], ROLE_LABELS[r][1]),
                    }))}
                  />
                ) : (
                  <Badge t="mute">{x(ROLE_LABELS[u.role]?.[0] ?? u.role, ROLE_LABELS[u.role]?.[1] ?? u.role)}</Badge>
                )}
              </div>

              <div className="flex gap-2 flex-wrap">
                <Btn
                  size="sm"
                  v="secondary"
                  onClick={() => togglePosts(u)}
                  st={u.postsCount === 0 ? "disabled" : "default"}
                >
                  {expandedId === u.id
                    ? x("পোস্ট লুকান", "Hide posts")
                    : x(`পোস্ট দেখুন (${u.postsCount})`, `View posts (${u.postsCount})`)}
                </Btn>
                {u.suspended ? (
                  <Btn
                    size="sm"
                    v="secondary"
                    st={busyId === u.id ? "disabled" : "default"}
                    onClick={() => toggleSuspend(u)}
                  >
                    {x("পুনরুদ্ধার", "Restore")}
                  </Btn>
                ) : (
                  <Btn
                    size="sm"
                    v="danger"
                    st={busyId === u.id ? "disabled" : "default"}
                    onClick={() => toggleSuspend(u)}
                  >
                    {x("বন্ধ করুন", "Suspend")}
                  </Btn>
                )}
                {isSuperAdmin && u.phone && !u.phoneVerified && (
                  <Btn
                    size="sm"
                    v="secondary"
                    st={busyId === u.id ? "disabled" : "default"}
                    onClick={() => phoneAction(u, "PATCH")}
                  >
                    {x("ফোন যাচাই করুন", "Verify phone")}
                  </Btn>
                )}
                {isSuperAdmin && u.phone && (
                  <Btn
                    size="sm"
                    v="danger"
                    st={busyId === u.id ? "disabled" : "default"}
                    onClick={() => phoneAction(u, "DELETE")}
                  >
                    {x("ফোন সরান", "Remove phone")}
                  </Btn>
                )}
              </div>

              {expandedId === u.id && (
                <div className="grid gap-2 border-t border-dashed border-line pt-3">
                  {postsLoading ? (
                    <p className="text-[13px] text-muted">{x("লোড হচ্ছে…", "Loading…")}</p>
                  ) : posts.length === 0 ? (
                    <p className="text-[13px] text-muted">{x("কোনো পোস্ট নেই।", "No posts.")}</p>
                  ) : (
                    posts.map((p) => (
                      <div key={p.id} className="flex items-center gap-3 flex-wrap text-[14px]">
                        <Link href={`/listing/${p.slug}`} target="_blank" className="flex-1 min-w-0 truncate hover:underline">
                          {p.title}
                        </Link>
                        <span className="text-muted text-[12px]">{p.status}</span>
                        <span className="text-muted text-[12px]">৳{lang === "bn" ? num(p.price, "bn") : p.price}</span>
                        {p.status !== "HIDDEN" && (
                          <Btn
                            size="sm"
                            v="secondary"
                            st={busyId === p.id ? "disabled" : "default"}
                            onClick={() => hidePost(u.id, p.id)}
                          >
                            {x("লুকান", "Hide")}
                          </Btn>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </Card>
          ))}
          {items.length === 0 && (
            <Card className="text-center py-10 text-muted">
              {x("কোনো ব্যবহারকারী পাওয়া যায়নি", "No users found")}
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
