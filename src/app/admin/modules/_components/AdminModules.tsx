// HatBodol — module flags, wired to the real database.
// GET /api/admin/modules lists ModuleFlag rows; toggling writes
// through PATCH /api/admin/modules/[key]. Books is locked ON and
// cannot be turned off, on the server as well as in the UI.

"use client";

import { toast } from "react-toastify";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiSend } from "@/lib/api";
import { useT2 } from "@/lib/i18n";
import { Banner, Pagination } from "@/components/ui";
import { AdminTitle } from "@/app/admin/_components/AdminUI";
import ModuleCard, { type Mod } from "./ModuleCard";

// Only 7 fixed flags, so the API has no paging; the shared
// Pagination still wires the list the same way as every other
// admin list (client-side slice, 6 per page).
const PER_PAGE = 6;

const ICONS: Record<string, string> = {
  books: "BookOpen",
  new_books: "BookPlus",
  mess_seats: "BedDouble",
  household_items: "Armchair",
  giveaway: "Gift",
  book_swap: "ArrowLeftRight",
  mess_leaving_bundle: "Package",
};

export default function AdminModules() {
  const x = useT2();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);

  const { data, isPending: loading } = useQuery({
    queryKey: ["admin", "modules"],
    queryFn: () =>
      apiGet<{
        modules: {
          key: string;
          labelBn: string;
          labelEn: string;
          isEnabled: boolean;
          isLocked: boolean;
          scope: string;
          areaCount: number;
        }[];
      }>("/api/admin/modules"),
  });
  const mods: Mod[] = (data?.modules ?? []).map((m) => ({
    key: m.key,
    name: [m.labelBn, m.labelEn],
    icon: ICONS[m.key] ?? "ToggleRight",
    core: m.isLocked,
    on: m.isEnabled,
    scope: m.scope,
    areaCount: m.areaCount,
  }));

  const patchMutation = useMutation({
    mutationFn: (values: {
      key: string;
      body: Record<string, unknown>;
      okMsg: string;
    }) =>
      apiSend<{ isEnabled: boolean; scope: string }>(
        `/api/admin/modules/${values.key}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values.body),
        },
      ),
    onSuccess: (data, values) => {
      queryClient.setQueryData<{
        modules: {
          key: string;
          labelBn: string;
          labelEn: string;
          isEnabled: boolean;
          isLocked: boolean;
          scope: string;
          areaCount: number;
        }[];
      }>(["admin", "modules"], (old) =>
        old
          ? {
              ...old,
              modules: old.modules.map((m) =>
                m.key === values.key
                  ? { ...m, isEnabled: data.isEnabled, scope: data.scope }
                  : m,
              ),
            }
          : old,
      );
      // The public nav / gates read ["modules"], so they pick the
      // new flag up without a reload.
      void queryClient.invalidateQueries({ queryKey: ["modules"] });
      toast.success(values.okMsg);
    },
    onError: () => {
      toast.error(x("হয়নি। আবার চেষ্টা করুন।", "Failed. Try again."));
    },
  });

  const patch = (key: string, body: Record<string, unknown>, okMsg: string) => {
    patchMutation.mutate({ key, body, okMsg });
  };

  const totalPages = Math.max(1, Math.ceil(mods.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedMods = mods.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const setOn = (key: string, on: boolean) => {
    const m = mods.find((v) => v.key === key);
    patch(
      key,
      { isEnabled: on },
      on
        ? x(`${m?.name[0] ?? ""} চালু হয়েছে`, `${m?.name[1] ?? ""} enabled`)
        : x(`${m?.name[0] ?? ""} বন্ধ হয়েছে`, `${m?.name[1] ?? ""} disabled`),
    );
  };

  const setScope = (key: string, scope: string) => {
    patch(key, { scope }, x("এলাকার পরিধি আপডেট হয়েছে", "Area scope updated"));
  };

  return (
    <div>
      <AdminTitle
        title={x("মডিউল ফ্ল্যাগ", "Module Flags")}
        sub={x(
          "মডিউল চালু করলে ব্যবহারকারীদের কাছে দেখা যাবে",
          "Enabled modules become visible to users",
        )}
      />

      {loading ? (
        <p className="text-[14px] text-muted py-6">{x("লোড হচ্ছে…", "Loading…")}</p>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {pagedMods.map((m) => (
              <ModuleCard key={m.key} mod={m} onToggle={setOn} onScope={setScope} />
            ))}
          </div>
          <div className="mt-4">
            <Pagination
              page={safePage}
              totalPages={totalPages}
              total={mods.length}
              perPage={PER_PAGE}
              onChange={setPage}
            />
          </div>
        </>
      )}

      <div className="mt-4">
        <Banner t="info" icon="Info">
          {x(
            "মডিউল চালু করলে ব্যবহারকারীর সেটিংস > মডিউল এবং হোম নেভিগেশনে দেখা যাবে।",
            "Turning a module on shows it in user Settings > Modules and Home navigation.",
          )}
        </Banner>
      </div>

      
    </div>
  );
}
