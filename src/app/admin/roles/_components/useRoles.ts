"use client";

// HatBadal — role management state, queries and mutations
// (create/edit/delete roles, assign/unassign users, 2FA retry).
// Split out of RolesClient.tsx; behaviour unchanged.

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { apiGet } from "@/lib/api";
import { useT2, useLang } from "@/lib/i18n";
import { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";
import {
  PER_PAGE,
  type AssignedUser,
  type PermissionInfo,
  type RoleRow,
  type SearchUser,
} from "./roles-shared";

export function useRoles() {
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


  return {
    x, lang, page, setPage, totpRetry, setTotpRetry, busy, editing,
    setEditing, labelBn, setLabelBn, labelEn, setLabelEn, roleKey,
    setRoleKey, picked, setPicked, deleteTarget, setDeleteTarget,
    usersRole, setUsersRole, usersPage, setUsersPage, search, setSearch,
    searchPage, setSearchPage, rolesQuery, roles, catalogue, totalPages,
    pageRoles, assignedQuery, searchQuery, openCreate, openEdit, saveRole,
    deleteRole, assign, unassign, permLabel,
  };
}

export type RolesState = ReturnType<typeof useRoles>;
