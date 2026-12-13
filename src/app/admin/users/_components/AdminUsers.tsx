// HatBodol — user management, wired to the real database.
// GET /api/admin/users (search, filter, paginated). Each row links
// to the public profile, shows the post count, and can expand to
// list that user's posts with a Hide button. Role change and phone
// verify / remove are Super Admin only; suspend / restore is Admin+.

"use client";

import { toast } from "react-toastify";

import { useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import {
  Avatar,
  Badge,
  Btn,
  Chip,
  Icon,
  Money,
  NativeSelect,
  Pagination,
  SkeletonList,
  SkeletonModalList,
} from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import PhoneVerificationToggle from "./PhoneVerificationToggle";

interface AdminUserRow {
  id: string;
  name: string;
  image: string | null;
  email: string | null;
  phone: string | null;
  phoneVerified: boolean;
  role: string;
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
  ["phone_verified", ["ফোন যাচাইকৃত", "Phone verified"]],
  ["phone_unverified", ["ফোন যাচাই হয়নি", "Phone unverified"]],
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
  const queryClient = useQueryClient();
  const isSuperAdmin =
    (session?.user as { role?: string } | undefined)?.role === "SUPER_ADMIN";
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  // Set when the phone-remove API answers needTwoFactor: the TOTP
  // modal opens and, after a correct code, retries the same remove
  // once. Phone verify (PATCH) never needs it.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isFetching: loading } = useQuery({
    queryKey: ["admin", "users", q, filter, page],
    queryFn: () =>
      apiGet<{ items: AdminUserRow[]; total: number; totalPages: number }>(
        `/api/admin/users?q=${encodeURIComponent(q)}&filter=${filter}&page=${page}&perPage=${PER_PAGE}`,
      ),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const { data: postsData, isFetching: postsLoading } = useQuery({
    queryKey: ["admin", "users", expandedId, "listings"],
    queryFn: () =>
      apiGet<{ items: UserPostRow[] }>(
        `/api/admin/users/${expandedId}/listings?page=1&perPage=10`,
      ),
    enabled: expandedId !== null,
  });
  const posts = postsData?.items ?? [];

  const reload = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
  };

  const fail = () => toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));

  const patchUserMutation = useMutation({
    mutationFn: (values: {
      id: string;
      body: Record<string, unknown>;
      okMsg: string;
    }) =>
      apiSend(`/api/admin/users/${values.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values.body),
      }),
    onMutate: (values) => {
      setBusyId(values.id);
    },
    onSuccess: (_d, values) => {
      toast.success(values.okMsg);
      reload();
    },
    onError: fail,
    onSettled: () => {
      setBusyId(null);
    },
  });

  const patchUser = (id: string, body: Record<string, unknown>, okMsg: string) => {
    patchUserMutation.mutate({ id, body, okMsg });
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
        toast.success(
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
    setExpandedId(expandedId === u.id ? null : u.id);
  };

  const hidePostMutation = useMutation({
    mutationFn: (values: { userId: string; listingId: string }) =>
      apiSend(`/api/admin/users/${values.userId}/listings/${values.listingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "hide" }),
      }),
    onMutate: (values) => {
      setBusyId(values.listingId);
    },
    onSuccess: (_d, values) => {
      toast.success(x("বিজ্ঞাপন লুকানো হয়েছে", "Listing hidden"));
      queryClient.setQueryData<{ items: UserPostRow[] }>(
        ["admin", "users", values.userId, "listings"],
        (old) =>
          old
            ? {
                ...old,
                items: old.items.map((p) =>
                  p.id === values.listingId ? { ...p, status: "HIDDEN" } : p,
                ),
              }
            : old,
      );
    },
    onError: fail,
    onSettled: () => {
      setBusyId(null);
    },
  });

  const hidePost = (userId: string, listingId: string) => {
    hidePostMutation.mutate({ userId, listingId });
  };

  return (
    <div>
      <AdminTitle
        title={x("ব্যবহারকারী ব্যবস্থাপনা", "User Management")}
        sub={x("বিশ্বস্ততা, ভূমিকা ও অ্যাকাউন্ট নিয়ন্ত্রণ", "Trust, roles and account controls")}
        actions={
          <form
            onSubmit={(e) => {
              e.preventDefault();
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
              setFilter(k);
              setPage(1);
            }}
          >
            {x(label[0], label[1])}
          </Chip>
        ))}
      </div>

      {loading && !data ? (
        <SkeletonList rows={5} avatar label={x("ব্যবহারকারী লোড হচ্ছে", "Loading users")} />
      ) : (
        <div className="grid gap-3">
          {items.map((u) => {
            const isSelf = session?.user?.id === u.id;
            return (
            <Card key={u.id} className="grid gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <Avatar n={u.name} img={u.image} s={40} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold flex items-center gap-2 flex-wrap">
                    <Link href={`/user/${u.id}`} className="hover:underline">
                      {u.name}
                    </Link>
                    {isSelf && <Badge t="acc">{x("আপনি", "You")}</Badge>}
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
                {isSuperAdmin ? (
                  <NativeSelect
                    value={u.role}
                    disabled={isSelf || busyId === u.id}
                    className={
                      isSelf || busyId === u.id
                        ? "opacity-70 [&_select]:bg-surface2 [&_select]:text-muted [&_select]:border-dashed [&_select]:cursor-not-allowed"
                        : undefined
                    }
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
                    : x(`পোস্ট দেখুন (${num(u.postsCount, lang)})`, `View posts (${u.postsCount})`)}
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
                    st={isSelf || busyId === u.id ? "disabled" : "default"}
                    onClick={() => toggleSuspend(u)}
                  >
                    {isSelf ? x("নিজেকে বন্ধ করা যাবে না", "Cannot suspend yourself") : x("বন্ধ করুন", "Suspend")}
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
                    <SkeletonModalList rows={2} label={x("ব্যবহারকারীর পোস্ট লোড হচ্ছে", "Loading user posts")} />
                  ) : posts.length === 0 ? (
                    <p className="text-[13px] text-muted">{x("কোনো পোস্ট নেই।", "No posts.")}</p>
                  ) : (
                    posts.map((p) => (
                      <div key={p.id} className="flex items-center gap-3 flex-wrap text-[14px]">
                        <Link href={`/listing/${p.slug}`} target="_blank" className="flex-1 min-w-0 truncate hover:underline">
                          {p.title}
                        </Link>
                        <span className="text-muted text-[12px]">{p.status}</span>
                        <span className="text-muted text-[12px] tabular-nums"><Money v={p.price} /></span>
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
            );
          })}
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

      
    </div>
  );
}
