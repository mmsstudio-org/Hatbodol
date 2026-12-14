// HatBodol — admin listings data/actions hook.

"use client";

import { toast } from "react-toastify";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useT2, useLang } from "@/lib/i18n";
import { responseNeedsTotp } from "@/components/auth/TotpConfirmModal";
import { useModules } from "@/lib/modules-client";
import type { ListingSort } from "@/lib/listing-sort";
import {
  MODULE_FILTERS, PER_PAGE, type AdminListingRow,
} from "./listings-shared";

export function useAdminListings() {
  const x = useT2();
  const lang = useLang();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [filter, setFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [sort, setSort] = useState<ListingSort>("newest");
  const modules = useModules();
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminListingRow | null>(null);
  const [rejectRow, setRejectRow] = useState<AdminListingRow | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [revertRow, setRevertRow] = useState<AdminListingRow | null>(null);
  // Set when a delete / reject API answers needTwoFactor: the TOTP
  // modal opens and, after a correct code, retries the same action
  // once. Hide / unhide never need it.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);

  // Debounced search: typing only updates qInput. After 350ms of
  // quiet the trimmed text becomes the query and pagination resets
  // to page 1, so there is no request per keystroke. The fetch
  // signal cancels a superseded request, and React Query keys keep
  // any late response from replacing the current result.
  useEffect(() => {
    const next = qInput.trim();
    if (next === q) return;
    const timer = setTimeout(() => {
      setQ(next);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [qInput, q]);

  const enabledModuleValues = new Set<string>(["books"]);
  for (const m of modules ?? []) {
    if (m.isEnabled || m.key === "books") {
      enabledModuleValues.add(
        m.key === "mess_leaving_bundle" ? "mess_leaving" : m.key,
      );
    }
  }
  const moduleOptions = MODULE_FILTERS.filter(
    ([k]) => k === "all" || enabledModuleValues.has(k),
  );
  // A module switched off while selected falls back to All.
  const effectiveModuleFilter =
    modules &&
    moduleFilter !== "all" &&
    !enabledModuleValues.has(moduleFilter)
      ? "all"
      : moduleFilter;

  const listingsKey = ["admin", "listings", filter, effectiveModuleFilter, sort, q, page] as const;
  const { data, isFetching: loading } = useQuery({
    queryKey: listingsKey,
    queryFn: ({ signal }) =>
      apiGet<{
        items: AdminListingRow[];
        total: number;
        totalPages: number;
        counts: Record<string, number>;
        moduleCounts: Record<string, number>;
      }>(
        `/api/admin/listings?status=${filter}&module=${effectiveModuleFilter}&sort=${sort}&q=${encodeURIComponent(q)}&page=${page}&perPage=${PER_PAGE}`,
        { signal },
      ),
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const fail = () => toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));

  const act = (row: AdminListingRow, action: string, reason?: string) => {
    setBusyId(row.id);
    fetch(`/api/admin/listings/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason }),
    })
      .then(async (res) => {
        if (await responseNeedsTotp(res)) {
          setTotpRetry(() => () => act(row, action, reason));
          return null;
        }
        if (!res.ok) throw new Error("action failed");
        return res.json();
      })
      .then((d) => {
        if (!d) return;
        const status = (d as { status: string }).status;
        queryClient.setQueryData<{
          items: AdminListingRow[];
          total: number;
          totalPages: number;
        }>(listingsKey, (old) => {
          if (!old) return old;
          if (status === "DELETED") {
            return {
              ...old,
              items: old.items.filter((l) => l.id !== row.id),
              total: Math.max(0, old.total - 1),
            };
          }
          return {
            ...old,
            items: old.items.map((l) =>
              l.id === row.id ? { ...l, status } : l,
            ),
          };
        });
        void queryClient.invalidateQueries({
          queryKey: ["admin", "listings"],
        });
        toast.success(
          action === "delete"
            ? x("বিজ্ঞাপন মুছে ফেলা হয়েছে", "Listing deleted")
            : action === "hide"
              ? x("বিজ্ঞাপন লুকানো হয়েছে", "Listing hidden")
              : action === "unhide"
                ? x("বিজ্ঞাপন আবার দেখানো হচ্ছে", "Listing visible again")
                : x("প্রত্যাখ্যান করা হয়েছে", "Rejected"),
        );
      })
      .catch(fail)
      .finally(() => setBusyId(null));
  };

  const revertSold = (row: AdminListingRow, reason: string, blockBuyer: boolean) => {
    setBusyId(row.id);
    fetch(`/api/listings/${row.id}/revert-sold`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason, blockBuyer }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("revert failed");
        setRevertRow(null);
        void queryClient.invalidateQueries({ queryKey: ["admin", "listings"] });
        toast.success(x("বিজ্ঞাপন আবার Active হয়েছে", "Listing is Active again"));
      })
      .catch(fail)
      .finally(() => setBusyId(null));
  };

  return {
    x, lang, qInput, setQ, setQInput, filter, setFilter,
    setModuleFilter, sort, setSort, page, setPage, busyId,
    confirmDelete, setConfirmDelete, rejectRow, setRejectRow,
    rejectReason, setRejectReason, revertRow, setRevertRow,
    totpRetry, setTotpRetry, moduleOptions, effectiveModuleFilter,
    data, items, total, totalPages, loading, act, revertSold,
  };
}
