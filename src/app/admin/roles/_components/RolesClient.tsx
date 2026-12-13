// HatBodol — role management (fix batch 4). Super Admin only; the
// API enforces it and this page shows the same gate. A separate
// panel (not inside Site Settings): list roles, create a role,
// toggle its permissions, delete it, assign/unassign users.
// Documentation and Site Settings permissions are grantable here;
// without a grant they stay Super Admin only. Every change is a
// sensitive action: when the 15-minute TOTP window has expired the
// API answers needTwoFactor, the code modal opens, and the same
// action retries after a correct code.

"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { apiGet } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import { Badge, Btn, Icon, Modal, Pagination, Switch, SkeletonCardGrid, SkeletonModalList } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";

interface RoleRow {
  id: string;
  key: string;
  labelBn: string;
  labelEn: string;
  isSystem: boolean;
  permissions: string[];
  userCount: number;
}

interface PermissionInfo {
  key: string;
  labelBn: string;
  labelEn: string;
}

interface AssignedUser {
  id: string;
  name: string;
  email: string | null;
  role: string;
  assignedAt: string;
}

interface SearchUser {
  id: string;
  name: string;
  email: string | null;
  role: string;
}

const PER_PAGE = 10;

const GROUPS: { id: string; title: [string, string]; match: (k: string) => boolean }[] = [
  {
    id: "admin",
    title: ["প্রশাসন সেকশন", "Admin sections"],
    match: (k) => k.startsWith("admin."),
  },
  {
    id: "docs",
    title: ["ডকুমেন্টেশন", "Documentation"],
    match: (k) => k.startsWith("documentation."),
  },
  {
    id: "settings",
    title: ["সাইট সেটিংস", "Site Settings"],
    match: (k) => k.startsWith("site_settings."),
  },
];

export default function RolesClient() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);
  const [busy, setBusy] = useState(false);

  // Editor state: null = closed, "new" = create, RoleRow = edit.
  const [editing, setEditing] = useState<RoleRow | "new" | null>(null);
  const [labelBn, setLabelBn] = useState("");
  const [labelEn, setLabelEn] = useState("");
  const [roleKey, setRoleKey] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  const [deleteTarget, setDeleteTarget] = useState<RoleRow | null>(null);

  // Users panel state.
  const [usersRole, setUsersRole] = useState<RoleRow | null>(null);
  const [usersPage, setUsersPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchPage, setSearchPage] = useState(1);

  const rolesQuery = useQuery({
    queryKey: ["admin", "roles"],
    queryFn: () =>
      apiGet<{ roles: RoleRow[]; permissions: PermissionInfo[] }>(
        "/api/admin/roles",
      ),
  });
  const roles = rolesQuery.data?.roles ?? [];
  const catalogue = rolesQuery.data?.permissions ?? [];
  const totalPages = Math.max(1, Math.ceil(roles.length / PER_PAGE));
  const pageRoles = roles.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const assignedQuery = useQuery({
    queryKey: ["admin", "roles", usersRole?.id, "users", usersPage],
    queryFn: () =>
      apiGet<{
        items: AssignedUser[];
        total: number;
        totalPages: number;
      }>(`/api/admin/roles/${usersRole?.id}/users?page=${usersPage}`),
    enabled: Boolean(usersRole),
  });

  const searchQuery = useQuery({
    queryKey: ["admin", "roles", "user-search", search, searchPage],
    queryFn: () =>
      apiGet<{ items: SearchUser[]; total: number; totalPages: number }>(
        `/api/admin/users?q=${encodeURIComponent(search)}&page=${searchPage}`,
      ),
    enabled: Boolean(usersRole) && search.trim().length >= 2,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "roles"] });
  };

  /** Run one sensitive mutation; on needTwoFactor open the code
   *  modal and retry the exact same call after verification. */
  const mutate = async (
    run: () => Promise<Response>,
    successMsg: string,
  ): Promise<boolean> => {
    setBusy(true);
    try {
      const res = await run();
      if (await responseNeedsTotp(res)) {
        setTotpRetry(() => () => void mutate(run, successMsg));
        return false;
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error ?? "failed");
      }
      toast.success(successMsg);
      refresh();
      return true;
    } catch (e) {
      toast.error(
        e instanceof Error && e.message !== "failed"
          ? e.message
          : x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."),
      );
      return false;
    } finally {
      setBusy(false);
    }
  };

  const openCreate = () => {
    setLabelBn("");
    setLabelEn("");
    setRoleKey("");
    setPicked([]);
    setEditing("new");
  };

  const openEdit = (role: RoleRow) => {
    setLabelBn(role.labelBn);
    setLabelEn(role.labelEn);
    setRoleKey(role.key);
    setPicked(role.permissions);
    setEditing(role);
  };

  const saveRole = async () => {
    if (!labelBn.trim() || !labelEn.trim()) {
      toast.error(
        x("বাংলা ও ইংরেজি নাম দুটোই দিন।", "Give both the Bangla and English name."),
      );
      return;
    }
    const isNew = editing === "new";
    const ok = await mutate(
      () =>
        fetch(isNew ? "/api/admin/roles" : `/api/admin/roles/${(editing as RoleRow).id}`, {
          method: isNew ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            labelBn: labelBn.trim(),
            labelEn: labelEn.trim(),
            ...(isNew && roleKey.trim() ? { key: roleKey.trim() } : {}),
            permissions: picked,
          }),
        }),
      isNew
        ? x("রোল তৈরি হয়েছে।", "Role created.")
        : x("রোল সংরক্ষিত হয়েছে।", "Role saved."),
    );
    if (ok) setEditing(null);
  };

  const deleteRole = async () => {
    if (!deleteTarget) return;
    const ok = await mutate(
      () =>
        fetch(`/api/admin/roles/${deleteTarget.id}`, { method: "DELETE" }),
      x("রোল মুছে ফেলা হয়েছে।", "Role deleted."),
    );
    if (ok) setDeleteTarget(null);
  };

  const assign = async (user: SearchUser) => {
    if (!usersRole) return;
    await mutate(
      () =>
        fetch(`/api/admin/roles/${usersRole.id}/users`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user.id }),
        }),
      x("ব্যবহারকারী যোগ করা হয়েছে।", "User assigned."),
    );
  };

  const unassign = async (user: AssignedUser) => {
    if (!usersRole) return;
    await mutate(
      () =>
        fetch(`/api/admin/roles/${usersRole.id}/users`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: user.id }),
        }),
      x("ব্যবহারকারী সরানো হয়েছে।", "User unassigned."),
    );
  };

  const permLabel = (key: string) => {
    const info = catalogue.find((c) => c.key === key);
    return info ? x(info.labelBn, info.labelEn) : key;
  };

  if (rolesQuery.isError) {
    return (
      <Card className="text-center py-12 grid gap-2 justify-items-center">
        <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
          <Icon n="Lock" s={24} />
        </span>
        <div className="font-serif font-bold text-[17px]">
          {x("শুধু Super Admin", "Super Admin only")}
        </div>
        <p className="text-[14px] text-muted">
          {x(
            "রোল ব্যবস্থাপনা শুধু Super Admin করতে পারেন।",
            "Only a Super Admin can manage roles.",
          )}
        </p>
      </Card>
    );
  }

  return (
    <div>
      <AdminTitle
        title={x("রোল", "Roles")}
        sub={x(
          "রোল তৈরি করুন, অনুমতি ঠিক করুন, ব্যবহারকারী যোগ করুন। ডকুমেন্টেশন ও সাইট সেটিংস অনুমতি দিলেই খুলবে।",
          "Create roles, set permissions, assign users. Documentation and Site Settings open only with a grant.",
        )}
        actions={
          <Btn size="sm" icon="Plus" onClick={openCreate}>
            {x("নতুন রোল", "New role")}
          </Btn>
        }
      />

      {rolesQuery.isPending ? (
<SkeletonCardGrid cards={4} image={false} label={x("রোল লোড হচ্ছে", "Loading roles")} className="grid gap-4 lg:grid-cols-2" />
      ) : roles.length === 0 ? (
        <Card className="py-12 grid gap-3 justify-items-center text-center">
          <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
            <Icon n="Users" s={24} />
          </span>
          <b className="font-serif text-[17px]">
            {x("এখনো কোনো রোল তৈরি হয়নি", "No roles created yet")}
          </b>
          <p className="text-[14px] text-muted sm:w-2/3 lg:w-1/2">
            {x(
              "রোল বানিয়ে ঠিক করুন কে কোন অংশ দেখতে বা বদলাতে পারবে। অনুমতি না পাওয়া পর্যন্ত সবকিছু শুধু Super Admin-এর হাতে থাকে।",
              "Create a role to decide who can see or change each part. Until a permission is granted, everything stays with the Super Admin.",
            )}
          </p>
          <Btn icon="Plus" onClick={openCreate}>
            {x("প্রথম রোল তৈরি করুন", "Create the first role")}
          </Btn>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2 items-stretch">
            {pageRoles.map((role) => (
              <Card
                key={role.id}
                className={`grid gap-3 content-start h-full ${pageRoles.length === 1 ? "lg:col-span-2" : ""}`}
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <span className="grid gap-0.5">
                    <b className="flex items-center gap-2 flex-wrap">
                      {x(role.labelBn, role.labelEn)}
                      {role.isSystem && (
                        <Badge t="acc">{x("সিস্টেম", "System")}</Badge>
                      )}
                    </b>
                    <span className="text-[12px] text-muted tabular-nums">
                      {x("ব্যবহারকারী", "Users")}: {num(role.userCount, lang)}
                      {" · "}
                      {x("অনুমতি", "Permissions")}: {num(role.permissions.length, lang)}
                    </span>
                  </span>
                  <span className="flex gap-1.5 flex-wrap">
                    <Btn v="secondary" size="sm" icon="Pencil" onClick={() => openEdit(role)}>
                      {x("সম্পাদনা", "Edit")}
                    </Btn>
                    <Btn
                      v="secondary"
                      size="sm"
                      icon="Users"
                      onClick={() => {
                        setUsersRole(role);
                        setUsersPage(1);
                        setSearch("");
                        setSearchPage(1);
                      }}
                    >
                      {x("ব্যবহারকারী", "Users")}
                    </Btn>
                    {!role.isSystem && (
                      <Btn v="danger" size="sm" icon="Trash2" onClick={() => setDeleteTarget(role)}>
                        {x("মুছুন", "Delete")}
                      </Btn>
                    )}
                  </span>
                </div>
                {role.permissions.length === 0 ? (
                  <p className="text-[13px] text-muted">
                    {x("কোনো অনুমতি নেই।", "No permissions.")}
                  </p>
                ) : (
                  <div className="flex gap-1.5 flex-wrap">
                    {role.permissions.map((key) => (
                      <Badge key={key}>{permLabel(key)}</Badge>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
          <div className="mt-4">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={roles.length}
              perPage={PER_PAGE}
              onChange={setPage}
            />
          </div>
        </>
      )}

      {/* Create / edit role */}
      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setEditing(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full md:w-4/5 lg:w-3/4 xl:w-2/3">
            <Modal
              title={
                editing === "new"
                  ? x("নতুন রোল তৈরি করুন", "Create a new role")
                  : x("রোল সম্পাদনা", "Edit role")
              }
              sub={x(
                "নাম দিন, তারপর এই রোলের অনুমতিগুলো চালু করুন।",
                "Give it a name, then switch on the permissions this role gets.",
              )}
              onClose={() => setEditing(null)}
              closeLabel={x("বন্ধ", "Close")}
              w="w-full"
              foot={
                <>
                  <span className="mr-auto text-[12.5px] text-muted">
                    {labelBn.trim() && labelEn.trim()
                      ? x(
                          `অনুমতি বাছাই: ${num(picked.length, lang)}টি`,
                          `${picked.length} permission${picked.length === 1 ? "" : "s"} selected`,
                        )
                      : x(
                          "বাংলা ও ইংরেজি নাম দুটোই লাগবে।",
                          "Both the Bangla and English name are required.",
                        )}
                  </span>
                  <Btn v="secondary" onClick={() => setEditing(null)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn
                    icon={editing === "new" ? "Plus" : "Check"}
                    st={busy || !labelBn.trim() || !labelEn.trim() ? "disabled" : "default"}
                    onClick={() => void saveRole()}
                  >
                    {busy
                      ? x("সংরক্ষণ হচ্ছে…", "Saving…")
                      : editing === "new"
                        ? x("রোল তৈরি করুন", "Create role")
                        : x("সংরক্ষণ করুন", "Save changes")}
                  </Btn>
                </>
              }
            >
              <div className="grid gap-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5 content-start">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-semibold">
                        {x("বাংলা নাম", "Bangla name")}{" "}
                        <span className="text-bad" aria-hidden>
                          *
                        </span>
                      </span>
                      <span className="text-[11.5px] text-muted tabular-nums">
                        {num(labelBn.length, lang)}/{num(60, lang)}
                      </span>
                    </span>
                    <input
                      value={labelBn}
                      autoFocus
                      maxLength={60}
                      onChange={(e) => setLabelBn(e.target.value)}
                      placeholder={x("যেমন: সহায়তা দল", "e.g. সহায়তা দল")}
                      className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent w-full"
                    />
                  </label>
                  <label className="grid gap-1.5 content-start">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-semibold">
                        {x("ইংরেজি নাম", "English name")}{" "}
                        <span className="text-bad" aria-hidden>
                          *
                        </span>
                      </span>
                      <span className="text-[11.5px] text-muted tabular-nums">
                        {num(labelEn.length, lang)}/{num(60, lang)}
                      </span>
                    </span>
                    <input
                      value={labelEn}
                      maxLength={60}
                      onChange={(e) => setLabelEn(e.target.value)}
                      placeholder={x("যেমন: Support Team", "e.g. Support Team")}
                      className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent w-full"
                    />
                  </label>
                </div>
                {editing === "new" && (
                  <label className="grid gap-1.5 sm:w-1/2">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="text-[13px] font-semibold">
                        {x("কী (ঐচ্ছিক)", "Key (optional)")}
                      </span>
                      <span className="text-[11.5px] text-muted tabular-nums">
                        {num(roleKey.length, lang)}/{num(40, lang)}
                      </span>
                    </span>
                    <input
                      value={roleKey}
                      maxLength={40}
                      onChange={(e) => setRoleKey(e.target.value)}
                      placeholder="support-team"
                      className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent w-full font-mono"
                    />
                    <span className="text-[12px] text-muted">
                      {x(
                        "খালি রাখলে ইংরেজি নাম থেকে তৈরি হবে। ছোট হাতের ইংরেজি অক্ষর, সংখ্যা আর হাইফেন।",
                        "Leave empty to build it from the English name. Lowercase letters, numbers and hyphens.",
                      )}
                    </span>
                  </label>
                )}
                <h4 className="text-[13px] font-semibold">
                  {x("অনুমতি", "Permissions")}
                </h4>
                <div className="columns-1 md:columns-2 gap-3">
                  {GROUPS.map((group) => {
                    const items = catalogue.filter((c) => group.match(c.key));
                    if (items.length === 0) return null;
                    const groupOn = items.filter((c) => picked.includes(c.key)).length;
                    return (
                      <section
                        key={group.id}
                        className="mb-3 break-inside-avoid rounded-lg border border-line bg-surface2/50 p-3 grid gap-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="text-[13px] font-semibold">
                            {x(group.title[0], group.title[1])}
                          </h5>
                          <span className="text-[11.5px] text-muted tabular-nums">
                            {num(groupOn, lang)}/{num(items.length, lang)}
                          </span>
                        </div>
                        {items.map((info) => {
                          const on = picked.includes(info.key);
                          return (
                            <div
                              key={info.key}
                              className="flex items-center justify-between gap-3 rounded-[8px] border border-line bg-surface px-3 py-2.5"
                            >
                              <span className="grid min-w-0">
                                <span className="text-[14px] font-medium leading-snug">
                                  {x(info.labelBn, info.labelEn)}
                                </span>
                                <span className="text-[11px] text-muted font-mono break-all">
                                  {info.key}
                                </span>
                              </span>
                              <Switch
                                on={on}
                                ariaLabel={x(info.labelBn, info.labelEn)}
                                onChange={(v) =>
                                  setPicked((prev) =>
                                    v
                                      ? [...prev, info.key]
                                      : prev.filter((k) => k !== info.key),
                                  )
                                }
                              />
                            </div>
                          );
                        })}
                      </section>
                    );
                  })}
                </div>
              </div>
            </Modal>
          </div>
        </div>
      )}

      {/* Assigned users + picker */}
      {usersRole && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setUsersRole(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full md:w-3/4 lg:w-2/3 xl:w-3/5">
            <Modal
              title={`${x(usersRole.labelBn, usersRole.labelEn)} · ${x("ব্যবহারকারী", "Users")}`}
              sub={x(
                "এই রোলের ব্যবহারকারী দেখুন, নতুন কাউকে যোগ করুন বা সরিয়ে দিন।",
                "See who has this role, assign someone new, or remove them.",
              )}
              onClose={() => setUsersRole(null)}
              closeLabel={x("বন্ধ", "Close")}
              w="w-full"
              foot={
                <Btn v="secondary" onClick={() => setUsersRole(null)}>
                  {x("বন্ধ", "Close")}
                </Btn>
              }
            >
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <b className="text-[13px]">
                    {x("যোগ করা ব্যবহারকারী", "Assigned users")}
                  </b>
                  {assignedQuery.isPending ? (
<SkeletonModalList rows={3} label={x("যোগ করা ব্যবহারকারী লোড হচ্ছে", "Loading assigned users")} />
                  ) : (assignedQuery.data?.items.length ?? 0) === 0 ? (
                    <p className="text-[13px] text-muted">
                      {x("এখনো কেউ যোগ হয়নি।", "Nobody assigned yet.")}
                    </p>
                  ) : (
                    <>
                      {assignedQuery.data?.items.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between gap-3 py-1"
                        >
                          <span className="grid min-w-0">
                            <span className="text-[14px] truncate">{u.name}</span>
                            <span className="text-[12px] text-muted truncate">
                              {u.email ?? ""} · {u.role}
                            </span>
                          </span>
                          <Btn
                            v="danger"
                            size="sm"
                            st={busy ? "disabled" : "default"}
                            onClick={() => void unassign(u)}
                          >
                            {x("সরান", "Remove")}
                          </Btn>
                        </div>
                      ))}
                      <Pagination
                        page={usersPage}
                        totalPages={assignedQuery.data?.totalPages ?? 1}
                        total={assignedQuery.data?.total}
                        perPage={PER_PAGE}
                        onChange={setUsersPage}
                      />
                    </>
                  )}
                </div>
                <div className="grid gap-2">
                  <b className="text-[13px]">
                    {x("ব্যবহারকারী খুঁজে যোগ করুন", "Find and assign a user")}
                  </b>
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setSearchPage(1);
                    }}
                    placeholder={x("নাম, ইমেইল বা ফোন…", "Name, email or phone…")}
                    className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
                  />
                  {search.trim().length >= 2 &&
                    (searchQuery.isPending ? (
<SkeletonModalList rows={3} label={x("ব্যবহারকারী খোঁজা হচ্ছে", "Searching users")} />
                    ) : (searchQuery.data?.items.length ?? 0) === 0 ? (
                      <p className="text-[13px] text-muted">
                        {x("কেউ পাওয়া যায়নি।", "No user found.")}
                      </p>
                    ) : (
                      <>
                        {searchQuery.data?.items.map((u) => (
                          <div
                            key={u.id}
                            className="flex items-center justify-between gap-3 py-1"
                          >
                            <span className="grid min-w-0">
                              <span className="text-[14px] truncate">{u.name}</span>
                              <span className="text-[12px] text-muted truncate">
                                {u.email ?? ""} · {u.role}
                              </span>
                            </span>
                            <Btn
                              size="sm"
                              st={busy ? "disabled" : "default"}
                              onClick={() => void assign(u)}
                            >
                              {x("যোগ করুন", "Assign")}
                            </Btn>
                          </div>
                        ))}
                        <Pagination
                          page={searchPage}
                          totalPages={searchQuery.data?.totalPages ?? 1}
                          total={searchQuery.data?.total}
                          perPage={PER_PAGE}
                          onChange={setSearchPage}
                        />
                      </>
                    ))}
                </div>
              </div>
            </Modal>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setDeleteTarget(null)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="relative w-full sm:w-2/3 lg:w-1/2 xl:w-2/5">
            <Modal
              title={x("রোল মুছবেন?", "Delete this role?")}
              onClose={() => setDeleteTarget(null)}
              closeLabel={x("বন্ধ", "Close")}
              w="w-full"
              foot={
                <>
                  <Btn v="secondary" onClick={() => setDeleteTarget(null)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn
                    v="danger"
                    st={busy ? "disabled" : "default"}
                    onClick={() => void deleteRole()}
                  >
                    {x("মুছে ফেলুন", "Delete")}
                  </Btn>
                </>
              }
            >
              <p className="text-[14px]">
                {x(
                  "রোলটি আর এর সব ব্যবহারকারী-যোগ মুছে যাবে। অডিট লগে রেকর্ড থাকবে।",
                  "The role and all its user assignments will be deleted. The audit log keeps a record.",
                )}
              </p>
              <p className="text-[14px] font-semibold mt-2">
                {x(deleteTarget.labelBn, deleteTarget.labelEn)}
              </p>
            </Modal>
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
