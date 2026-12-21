// HatBadal — user management, wired to the real database.
// GET /api/admin/users (search, filter, paginated). Each row links
// to the public profile, shows the post count, and can expand to
// list that user's posts with a Hide button. Role change and phone
// verify / remove are Super Admin only; suspend / restore is Admin+.

"use client";

import { toast } from "react-toastify";
import { formatLocation } from "@/lib/location-display";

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
  Icon,
  Money,
  NativeSelect,
  Pagination,
  PhoneVerifiedBadge,
  SellerTrustBadge,
  SkeletonList,
  SkeletonModalList,
} from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";
import PhoneVerificationToggle from "./PhoneVerificationToggle";
import { ListingThumb } from "@/components/ui/BookCover";
import UserActionsModal, { type AdminUserRow } from "./UserActionsModal";


interface UserPostRow {
  id: string;
  slug: string;
  title: string;
  price: number;
  status: string;
  createdAt: string;
  areaBn: string;
  areaEn: string;
  upazilaBn: string | null;
  upazilaEn: string | null;
  districtBn: string | null;
  districtEn: string | null;
  author: string | null;
  module: string;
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
  const [actionsUser, setActionsUser] = useState<AdminUserRow | null>(null);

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
      void queryClient.invalidateQueries({
        queryKey: ["admin", "users", values.id, "history"],
      });
    },
    onError: fail,
    onSettled: () => {
      setBusyId(null);
    },
  });

  const patchUser = (id: string, body: Record<string, unknown>, okMsg: string) => {
    patchUserMutation.mutate({ id, body, okMsg });
  };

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

  const reset2fa = (u: AdminUserRow) => {
    setBusyId(u.id);
    fetch(`/api/admin/users/${u.id}/reset-2fa`, { method: "POST" })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => reset2fa(u));
          return;
        }
        if (!res.ok) throw new Error("reset failed");
        toast.success(x("2FA রিসেট হয়েছে", "2FA reset done"));
        reload();
      })
      .catch(fail)
      .finally(() => setBusyId(null));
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
      toast.success(x("লিস্টিং লুকানো হয়েছে", "Listing hidden"));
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

      <div className="mb-4">
        <NativeSelect
          value={filter}
          ariaLabel={x("ব্যবহারকারী ফিল্টার", "Filter users")}
          className="w-full sm:w-64"
          options={FILTERS.map(([k, label]) => ({
            value: k,
            label: x(label[0], label[1]),
          }))}
          onChange={(k) => {
            setFilter(k);
            setPage(1);
          }}
        />
      </div>

      {loading && !data ? (
        <SkeletonList rows={5} avatar label={x("ব্যবহারকারী লোড হচ্ছে", "Loading users")} />
      ) : (
        <div className="grid gap-3">
          {items.map((u) => {
            const isSelf = session?.user?.id === u.id;
            return (
            <Card key={u.id} className="grid min-w-0 gap-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar n={u.name} img={u.image} s={44} />
                <Link
                  href={`/user/${u.id}`}
                  className="min-w-0 flex-1 break-words text-[15px] font-semibold leading-snug hover:underline"
                >
                  {u.name}
                </Link>
                <button
                  type="button"
                  aria-label={x("অ্যাকশন", "Actions")}
                  title={x("অ্যাকশন", "Actions")}
                  onClick={() => setActionsUser(u)}
                  className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-[6px] border border-line bg-surface text-ink hover:bg-surface2"
                >
                  <Icon n="MoreVertical" s={18} />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 [&>span]:min-h-6 [&>span]:px-1.5 [&>span]:py-0">
                {isSelf && <Badge t="acc">{x("আপনি", "You")}</Badge>}
                <Badge t="mute">
                  {x(ROLE_LABELS[u.role]?.[0] ?? u.role, ROLE_LABELS[u.role]?.[1] ?? u.role)}
                </Badge>
                <SellerTrustBadge trusted={u.trusted} />
                <PhoneVerifiedBadge verified={u.phoneVerified} showUnverified={Boolean(u.phone)} />
                {u.suspended && <Badge t="bad">{x("বন্ধ", "Suspended")}</Badge>}
              </div>
              <div className="text-[12px] leading-relaxed text-muted break-words [overflow-wrap:anywhere]">
                {u.email ?? ""}
                {u.googleName && u.displayName
                  ? ` · ${x("গুগল নাম", "Google name")}: ${u.googleName}`
                  : ""}
                {u.areaBn ? ` · ${formatLocation({ areaBn: u.areaBn, areaEn: u.areaEn ?? u.areaBn, upazilaBn: u.upazilaBn ?? null, upazilaEn: u.upazilaEn ?? null, districtBn: u.districtBn ?? null, districtEn: u.districtEn ?? null }, lang, true)}` : ""} ·{" "}
                {x("যোগ দিয়েছেন", "Joined")}{" "}
                {new Date(u.createdAt).toLocaleDateString(
                  lang === "bn" ? "bn-BD" : "en-GB",
                  { day: "numeric", month: "short", year: "numeric" },
                )}
              </div>
              <div className="text-[12px] text-muted tabular-nums">
                {num(u.postsCount, lang)} {x("লিস্টিং", "listings")} ·{" "}
                {num(u.soldCount, lang)} {x("বিক্রি", "sold")} ·{" "}
                {num(u.proposalsCount, lang)} {x("প্রস্তাব", "proposals")} ·{" "}
                {num(u.confirmedDeals, lang)} {x("নিশ্চিত লেনদেন", "confirmed deals")}
              </div>
              {u.suspended && u.suspendedReason && (
                <p className="text-[12px] text-bad">
                  {x("বন্ধের কারণ: ", "Suspension note: ")}
                  {u.suspendedReason}
                </p>
              )}

              {expandedId === u.id && (
                <div className="grid gap-2 border-t border-dashed border-line pt-3">
                  {postsLoading ? (
                    <SkeletonModalList rows={2} label={x("ব্যবহারকারীর পোস্ট লোড হচ্ছে", "Loading user posts")} />
                  ) : posts.length === 0 ? (
                    <p className="text-[13px] text-muted">{x("কোনো পোস্ট নেই।", "No posts.")}</p>
                  ) : (
                    posts.map((p) => (
                      <div key={p.id} className="flex items-center gap-3 flex-wrap text-[14px]">
                        <ListingThumb coverUrl={p.coverUrl} module={p.module} title={p.title} author={p.author} className="w-16" />
                        <Link href={`/listing/${p.slug}`} target="_blank" rel="noopener noreferrer" className="flex-1 min-w-0 truncate hover:underline">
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

      {actionsUser && (
        <UserActionsModal
          user={
            items.find((u) => u.id === actionsUser.id) ?? actionsUser
          }
          isSelf={session?.user?.id === actionsUser.id}
          isSuperAdmin={isSuperAdmin}
          busy={busyId === actionsUser.id}
          onClose={() => setActionsUser(null)}
          onPatch={(body, okMsg) => patchUser(actionsUser.id, body, okMsg)}
          onPhoneAction={(method) => phoneAction(actionsUser, method)}
          onReset2fa={() => reset2fa(actionsUser)}
          onViewPosts={() => {
            setActionsUser(null);
            setExpandedId(actionsUser.id);
          }}
        />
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
