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
        <Card>
          <p className="text-[14px] text-muted">
            {x("এখনো কোনো রোল নেই।", "No roles yet.")}
          </p>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2 items-start">
            {pageRoles.map((role) => (
              <Card key={role.id} className="grid gap-3 content-start">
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
          <div className="relative w-full sm:w-[560px]">
            <Modal
              title={
                editing === "new"
                  ? x("নতুন রোল", "New role")
                  : x("রোল সম্পাদনা", "Edit role")
              }
              w="w-full"
              foot={
                <>
                  <Btn v="ghost" onClick={() => setEditing(null)}>
                    {x("বাতিল", "Cancel")}
                  </Btn>
                  <Btn st={busy ? "disabled" : "default"} onClick={() => void saveRole()}>
                    {x("সংরক্ষণ", "Save")}
                  </Btn>
                </>
              }
            >
              <div className="grid gap-3">
                <label className="grid gap-1">
                  <span className="text-[13px] font-medium">
                    {x("বাংলা নাম", "Bangla name")}
                  </span>
                  <input
                    value={labelBn}
                    maxLength={60}
                    onChange={(e) => setLabelBn(e.target.value)}
                    className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
                  />
                </label>
                <label className="grid gap-1">
                  <span className="text-[13px] font-medium">
                    {x("ইংরেজি নাম", "English name")}
                  </span>
                  <input
                    value={labelEn}
                    maxLength={60}
                    onChange={(e) => setLabelEn(e.target.value)}
                    className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
                  />
                </label>
                {editing === "new" && (
                  <label className="grid gap-1">
                    <span className="text-[13px] font-medium">
                      {x("কী (ঐচ্ছিক)", "Key (optional)")}
                    </span>
                    <input
                      value={roleKey}
                      maxLength={40}
                      onChange={(e) => setRoleKey(e.target.value)}
                      placeholder="moderator"
                      className="h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
                    />
                    <span className="text-[12px] text-muted">
                      {x(
                        "খালি রাখলে ইংরেজি নাম থেকে তৈরি হবে।",
                        "Leave empty to build it from the English name.",
                      )}
                    </span>
                  </label>
                )}
                {GROUPS.map((group) => {
                  const items = catalogue.filter((c) => group.match(c.key));
                  if (items.length === 0) return null;
                  return (
                    <div key={group.id} className="grid gap-1.5">
                      <b className="text-[13px]">
                        {x(group.title[0], group.title[1])}
                      </b>
                      {items.map((info) => {
                        const on = picked.includes(info.key);
                        return (
                          <div
                            key={info.key}
                            className="flex items-center justify-between gap-3 py-1"
                          >
                            <span className="grid">
                              <span className="text-[14px]">
                                {x(info.labelBn, info.labelEn)}
                              </span>
                              <span className="text-[11px] text-muted">
                                {x("কী", "Key")}: <span className="font-mono">{info.key}</span>
                              </span>
                            </span>
                            <Switch
                              on={on}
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
                    </div>
                  );
                })}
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
          <div className="relative w-full sm:w-[560px]">
            <Modal
              title={`${x(usersRole.labelBn, usersRole.labelEn)} · ${x("ব্যবহারকারী", "Users")}`}
              w="w-full"
              foot={
                <Btn v="ghost" onClick={() => setUsersRole(null)}>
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
          <div className="relative w-full sm:w-[448px]">
            <Modal
              title={x("রোল মুছবেন?", "Delete this role?")}
              foot={
                <>
                  <Btn v="ghost" onClick={() => setDeleteTarget(null)}>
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
