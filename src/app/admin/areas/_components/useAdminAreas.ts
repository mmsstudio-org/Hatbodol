// HatBodol — admin Areas data/actions hook.

"use client";

import { toast } from "react-toastify";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2, useLang, num } from "@/lib/i18n";
import { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";
import { PER_PAGE, type AreaRow, type Crumb } from "./areas-shared";

export function useAdminAreas() {
  const x = useT2();
  const lang = useLang();
  const { data: session } = useSession();
  // Location delete is Super Admin ONLY (Batch 2 Step 3): the
  // delete button is hidden for everyone else, and the API
  // returns 403 for them too.
  const isSuperAdmin =
    (session?.user as { role?: string } | undefined)?.role ===
    "SUPER_ADMIN";
  const queryClient = useQueryClient();
  const [parentId, setParentId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [confirm, setConfirm] = useState<{
    row: AreaRow;
    next: boolean;
    descendants: number;
  } | null>(null);
  const [form, setForm] = useState<{
    mode: "create" | "edit";
    row?: AreaRow;
    nameBn: string;
    nameEn: string;
  } | null>(null);
  const [formError, setFormError] = useState(false);
  const [del, setDel] = useState<AreaRow | null>(null);
  const [delForce, setDelForce] = useState(false);
  const [delBusy, setDelBusy] = useState(false);
  // Set when the delete API answers needTwoFactor: the TOTP modal
  // opens and, after a correct code, retries this exact delete
  // once. `del` / `delForce` stay untouched while it is open.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);

  const areasKey = ["admin", "areas", parentId, page, q] as const;
  const areasParams = new URLSearchParams({
    page: String(page),
    perPage: String(PER_PAGE),
  });
  if (parentId) areasParams.set("parentId", parentId);
  if (q) areasParams.set("q", q);
  const {
    data: areasData,
    isFetching: loading,
    isError: error,
  } = useQuery({
    queryKey: areasKey,
    queryFn: () =>
      apiGet<{
        items: AreaRow[];
        breadcrumb: Crumb[];
        totalPages: number;
        total: number;
      }>(`/api/admin/areas?${areasParams}`),
  });
  const items = areasData?.items ?? [];
  const breadcrumb = areasData?.breadcrumb ?? [];
  const totalPages = areasData?.totalPages ?? 1;
  const total = areasData?.total ?? 0;

  // The level a new child gets in the current view. At the root the
  // list shows divisions, so Add creates a DIVISION; inside a
  // division it creates a DISTRICT, and so on down to SUB_AREA.
  // This is the level of the rows on screen, not "one below the
  // parent" — the old nextLevel math created DISTRICTs at the root.
  const parentLevel =
    breadcrumb.length === 0 ? null : breadcrumb[breadcrumb.length - 1].level;
  const addLevel =
    parentLevel === null
      ? "DIVISION"
      : parentLevel === "DIVISION"
        ? "DISTRICT"
        : parentLevel === "DISTRICT"
          ? "UPAZILA"
          : parentLevel === "UPAZILA"
            ? "AREA"
            : parentLevel === "AREA"
              ? "SUB_AREA"
              : null;

  const formMutation = useMutation({
    mutationFn: (values: { mode: "create" | "edit"; rowId?: string; nameBn: string; nameEn: string }) =>
      values.mode === "create"
        ? apiSend("/api/admin/areas", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              parentId,
              level: addLevel,
              nameBn: values.nameBn.trim(),
              nameEn: values.nameEn.trim(),
            }),
          })
        : apiSend(`/api/admin/areas/${values.rowId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              nameBn: values.nameBn.trim(),
              nameEn: values.nameEn.trim(),
            }),
          }),
    onSuccess: (_d, values) => {
      setForm(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "areas"] });
      toast.success(
        values.mode === "create"
          ? x("যোগ করা হয়েছে", "Added")
          : x("নাম বদলানো হয়েছে", "Renamed"),
      );
    },
    onError: () => {
      setFormError(true);
    },
  });
  const formBusy = formMutation.isPending;

  const submitForm = () => {
    if (!form) return;
    if (!form.nameBn.trim() || !form.nameEn.trim()) {
      setFormError(true);
      return;
    }
    setFormError(false);
    formMutation.mutate({
      mode: form.mode,
      rowId: form.row?.id,
      nameBn: form.nameBn,
      nameEn: form.nameEn,
    });
  };

  const submitDelete = async () => {
    if (!del) return;
    setDelBusy(true);
    try {
      const res = await fetch(
        `/api/admin/areas/${del.id}${delForce ? "?force=true" : ""}`,
        { method: "DELETE" },
      );
      if (await responseNeedsTotp(res)) {
        setTotpRetry(() => () => void submitDelete());
        return;
      }
      if (!res.ok) throw new Error("delete failed");
      const data = await res.json();
      setDel(null);
      setDelForce(false);
      void queryClient.invalidateQueries({ queryKey: ["admin", "areas"] });
      toast.success(
        x(`${num(data.deletedCount, lang)}টি মুছে ফেলা হয়েছে`, `${data.deletedCount} deleted`),
      );
    } catch {
      toast.error(x("মুছা যায়নি। আবার চেষ্টা করুন।", "Could not delete. Try again."));
      setDel(null);
    } finally {
      setDelBusy(false);
    }
  };

  const drill = (row: AreaRow) => {
    setParentId(row.id);
    setPage(1);
  };

  const goCrumb = (id: string | null) => {
    setParentId(id);
    setPage(1);
  };

  const submitSearch = () => {
    setQ(qInput.trim());
    setPage(1);
  };

  const toggleMutation = useMutation({
    mutationFn: (values: { row: AreaRow; next: boolean }) =>
      apiSend<{ descendants: number }>(`/api/admin/areas/${values.row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled: values.next }),
      }),
    onSuccess: (data, values) => {
      queryClient.setQueryData<{
        items: AreaRow[];
        breadcrumb: Crumb[];
        totalPages: number;
        total: number;
      }>(areasKey, (old) =>
        old
          ? {
              ...old,
              items: old.items.map((r) =>
                r.id === values.row.id
                  ? { ...r, isEnabled: values.next }
                  : r,
              ),
            }
          : old,
      );
      toast.success(
        values.next
          ? x("এলাকাটি চালু করা হয়েছে", "Area enabled")
          : x(
              `এলাকাটি বন্ধ করা হয়েছে · ${num(data.descendants, lang)}টি ভেতরের এলাকা লুকানো হয়েছে`,
              `Area disabled · ${data.descendants} inner areas hidden`,
            ),
      );
    },
    onError: () => {
      toast.error(x("বদল করা যায়নি। আবার চেষ্টা করুন।", "Could not change. Try again."));
    },
    onSettled: () => {
      setConfirm(null);
    },
  });
  const toggling = toggleMutation.isPending;

  const doToggle = () => {
    if (!confirm) return;
    toggleMutation.mutate({ row: confirm.row, next: confirm.next });
  };

  return {
    x, lang, isSuperAdmin, parentId, page, setPage,
    qInput, setQInput, confirm, setConfirm, form, setForm,
    formError, del, setDel, delForce, setDelForce, delBusy,
    totpRetry, setTotpRetry, items, breadcrumb, totalPages, total,
    loading, error, addLevel, formBusy, submitForm, submitDelete,
    drill, goCrumb, submitSearch, toggling, doToggle,
  };
}
