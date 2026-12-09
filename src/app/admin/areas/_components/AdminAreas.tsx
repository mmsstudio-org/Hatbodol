// HatBodol — admin Areas panel, rebuilt on the database.
// Drill-down: Divisions → click one → its Districts → Upazilas →
// Areas → Sub-areas. ANY row can be opened, even one with no children
// yet, so an admin can always add a child under it. Every level has a
// toggle switch. Toggling asks for confirmation first and explains the
// effect: turning a parent OFF hides it and all of its descendants
// everywhere (public pickers, onboarding, post flow) until it is
// turned back on. Mobile first, responsive, container width via the
// admin shell.

"use client";

import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useT2 } from "@/lib/i18n";
import { Btn, Field, Icon, Pagination, Switch } from "@/components/ui";
import { AdminTitle, Card } from "@/app/admin/_components/AdminUI";
import TotpConfirmModal, {
  responseNeedsTotp,
} from "@/components/auth/TotpConfirmModal";

interface AreaRow {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
  level: string;
  isEnabled: boolean;
  childrenCount: number;
  descendantsCount: number;
}

interface Crumb {
  id: string;
  nameBn: string;
  nameEn: string;
  level: string;
}

const LEVEL_LABEL: Record<string, [string, string]> = {
  DIVISION: ["বিভাগ", "Division"],
  DISTRICT: ["জেলা", "District"],
  UPAZILA: ["উপজেলা", "Upazila"],
  AREA: ["এলাকা", "Area"],
  SUB_AREA: ["সাব-এলাকা", "Sub-area"],
};

const PER_PAGE = 20;

export default function AdminAreas() {
  const x = useT2();
  const { data: session } = useSession();
  // Location delete is Super Admin ONLY (Batch 2 Step 3): the
  // delete button is hidden for everyone else, and the API
  // returns 403 for them too.
  const isSuperAdmin =
    (session?.user as { role?: string } | undefined)?.role ===
    "SUPER_ADMIN";
  const [parentId, setParentId] = useState<string | null>(null);
  const [items, setItems] = useState<AreaRow[]>([]);
  const [breadcrumb, setBreadcrumb] = useState<Crumb[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [confirm, setConfirm] = useState<{
    row: AreaRow;
    next: boolean;
    descendants: number;
  } | null>(null);
  const [toggling, setToggling] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [form, setForm] = useState<{
    mode: "create" | "edit";
    row?: AreaRow;
    nameBn: string;
    nameEn: string;
  } | null>(null);
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState(false);
  const [del, setDel] = useState<AreaRow | null>(null);
  const [delForce, setDelForce] = useState(false);
  const [delBusy, setDelBusy] = useState(false);
  // Set when the delete API answers needTwoFactor: the TOTP modal
  // opens and, after a correct code, retries this exact delete
  // once. `del` / `delForce` stay untouched while it is open.
  const [totpRetry, setTotpRetry] = useState<(() => void) | null>(null);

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

  const submitForm = async () => {
    if (!form) return;
    if (!form.nameBn.trim() || !form.nameEn.trim()) {
      setFormError(true);
      return;
    }
    setFormBusy(true);
    setFormError(false);
    try {
      const res =
        form.mode === "create"
          ? await fetch("/api/admin/areas", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                parentId,
                level: addLevel,
                nameBn: form.nameBn.trim(),
                nameEn: form.nameEn.trim(),
              }),
            })
          : await fetch(`/api/admin/areas/${form.row!.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                nameBn: form.nameBn.trim(),
                nameEn: form.nameEn.trim(),
              }),
            });
      if (!res.ok) throw new Error("save failed");
      setForm(null);
      setRefresh((r) => r + 1);
      setToast(
        form.mode === "create"
          ? x("যোগ করা হয়েছে", "Added")
          : x("নাম বদলানো হয়েছে", "Renamed"),
      );
    } catch {
      setFormError(true);
    } finally {
      setFormBusy(false);
    }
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
      setRefresh((r) => r + 1);
      setToast(
        x(`${data.deletedCount}টি মুছে ফেলা হয়েছে`, `${data.deletedCount} deleted`),
      );
    } catch {
      setToast(x("মুছা যায়নি। আবার চেষ্টা করুন।", "Could not delete. Try again."));
      setDel(null);
    } finally {
      setDelBusy(false);
    }
  };

  // Loads the current level. setState only happens inside the fetch
  // callbacks, guarded by `cancelled`, and the effect returns a
  // cleanup — the subscription pattern the lint rule allows.
  // Loading is switched on by the user actions (drill / search /
  // page change), not here.
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      page: String(page),
      perPage: String(PER_PAGE),
    });
    if (parentId) params.set("parentId", parentId);
    if (q) params.set("q", q);
    fetch(`/api/admin/areas?${params}`)
      .then((res) => {
        if (!res.ok) throw new Error("load failed");
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setItems(data.items);
        setBreadcrumb(data.breadcrumb);
        setTotalPages(data.totalPages);
        setTotal(data.total);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError(true);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [parentId, page, q, refresh]);

  const hideToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(hideToast, 2500);
    return () => clearTimeout(t);
  }, [toast, hideToast]);

  const drill = (row: AreaRow) => {
    setLoading(true);
    setParentId(row.id);
    setPage(1);
  };

  const goCrumb = (id: string | null) => {
    setLoading(true);
    setParentId(id);
    setPage(1);
  };

  const submitSearch = () => {
    setLoading(true);
    setQ(qInput.trim());
    setPage(1);
  };

  const doToggle = async () => {
    if (!confirm) return;
    setToggling(true);
    try {
      const res = await fetch(`/api/admin/areas/${confirm.row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled: confirm.next }),
      });
      if (!res.ok) throw new Error("toggle failed");
      const data = await res.json();
      setItems((prev) =>
        prev.map((r) =>
          r.id === confirm.row.id ? { ...r, isEnabled: confirm.next } : r,
        ),
      );
      setToast(
        confirm.next
          ? x("এলাকাটি চালু করা হয়েছে", "Area enabled")
          : x(
              `এলাকাটি বন্ধ করা হয়েছে · ${data.descendants}টি ভেতরের এলাকা লুকানো হয়েছে`,
              `Area disabled · ${data.descendants} inner areas hidden`,
            ),
      );
    } catch {
      setToast(x("বদল করা যায়নি। আবার চেষ্টা করুন।", "Could not change. Try again."));
    } finally {
      setToggling(false);
      setConfirm(null);
    }
  };

  return (
    <div>
      <AdminTitle
        title={x("এলাকা ব্যবস্থাপনা", "Area Management")}
        sub={x(
          "বিভাগ, জেলা, উপজেলা ও এলাকা চালু বা বন্ধ করুন। উপরের লেভেল বন্ধ থাকলে ভেতরের সব লেভেল সব জায়গায় লুকানো থাকে। এলাকা ম্যানুয়ালি যোগ করা হয় — পোস্ট অফিস কোনো লেভেল নয়।",
          "Enable or disable divisions, districts, upazilas and areas. When a parent level is off, everything inside it stays hidden everywhere. Areas are added manually — post offices are not a level.",
        )}
        actions={
          addLevel ? (
            <Btn
              size="sm"
              icon="Plus"
              onClick={() => setForm({ mode: "create", nameBn: "", nameEn: "" })}
            >
              {x(
                `${x(LEVEL_LABEL[addLevel][0], LEVEL_LABEL[addLevel][1])} যোগ করুন`,
                `Add ${LEVEL_LABEL[addLevel][1]}`,
              )}
            </Btn>
          ) : undefined
        }
      />

      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 flex-wrap text-[14px] mb-4">
        <button
          type="button"
          onClick={() => goCrumb(null)}
          className={`px-2.5 h-9 rounded-[6px] cursor-pointer ${parentId === null ? "font-semibold text-accent bg-accent-s" : "hover:bg-surface2"}`}
        >
          {x("সব বিভাগ", "All divisions")}
        </button>
        {breadcrumb.map((c) => (
          <span key={c.id} className="flex items-center gap-1.5">
            <Icon n="ChevronRight" s={15} c="text-muted" />
            <button
              type="button"
              onClick={() => goCrumb(c.id)}
              className={`px-2.5 h-9 rounded-[6px] cursor-pointer ${c.id === parentId ? "font-semibold text-accent bg-accent-s" : "hover:bg-surface2"}`}
            >
              {x(c.nameBn, c.nameEn)}
            </button>
          </span>
        ))}
      </div>

      {/* Search */}
      <div className="flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border border-line focus-within:border-accent mb-4">
        <Icon n="Search" s={18} c="text-muted" />
        <input
          value={qInput}
          onChange={(e) => setQInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submitSearch()}
          placeholder={x("এই লেভেলে খুঁজুন…", "Search this level…")}
          className="flex-1 bg-transparent outline-none min-w-0 text-[15px] placeholder:text-muted"
        />
        <button
          type="button"
          onClick={submitSearch}
          className="text-[14px] font-semibold text-accent cursor-pointer"
        >
          {x("খুঁজুন", "Search")}
        </button>
      </div>

      <Card className="p-0 overflow-hidden">
        {loading ? (
          <p className="p-4 text-[14px] text-muted">{x("লোড হচ্ছে…", "Loading…")}</p>
        ) : error ? (
          <p className="p-4 text-[14px] text-bad">
            {x("তালিকা লোড করা যায়নি।", "Could not load the list.")}
          </p>
        ) : items.length === 0 ? (
          <div className="p-6 grid gap-3 justify-items-center text-center">
            <p className="text-[14px] text-muted">
              {x(
                "এখানে এখনো কিছু নেই। নিচের বাটনে নতুনটা যোগ করুন।",
                "Nothing here yet. Add the first one below.",
              )}
            </p>
            {addLevel && (
              <Btn
                size="sm"
                icon="Plus"
                onClick={() => setForm({ mode: "create", nameBn: "", nameEn: "" })}
              >
                {x(
                  `${x(LEVEL_LABEL[addLevel][0], LEVEL_LABEL[addLevel][1])} যোগ করুন`,
                  `Add ${LEVEL_LABEL[addLevel][1]}`,
                )}
              </Btn>
            )}
          </div>
        ) : (
          <ul>
            {items.map((row) => {
              const lv = LEVEL_LABEL[row.level] ?? [row.level, row.level];
              return (
                <li
                  key={row.id}
                  className="flex items-center gap-2 min-h-12 px-3 border-b border-dashed border-line last:border-0"
                >
                  <Icon
                    n={row.level === "AREA" ? "MapPin" : "Folder"}
                    s={16}
                    c="text-muted shrink-0"
                  />
                  <button
                    type="button"
                    onClick={() => drill(row)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <span className={`block truncate text-[14px] font-medium ${row.isEnabled ? "" : "text-muted"}`}>
                      {x(row.nameBn, row.nameEn)}
                    </span>
                    <span className="block text-[12px] text-muted">
                      {x(lv[0], lv[1])}
                      {row.childrenCount > 0 &&
                        ` · ${row.childrenCount} ${x("টি ভেতরের", "inside")}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => drill(row)}
                    aria-label={x("ভেতরে যান", "Open")}
                    className="w-9 h-9 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
                  >
                    <Icon n="ChevronRight" s={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ mode: "edit", row, nameBn: row.nameBn, nameEn: row.nameEn })}
                    aria-label={x("নাম বদলান", "Rename")}
                    className="w-9 h-9 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
                  >
                    <Icon n="Pencil" s={16} c="text-muted" />
                  </button>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => { setDel(row); setDelForce(false); }}
                      aria-label={x("মুছে ফেলুন", "Delete")}
                      className="w-9 h-9 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
                    >
                      <Icon n="Trash2" s={16} c="text-bad" />
                    </button>
                  )}
                  <Switch
                    on={row.isEnabled}
                    onChange={() => setConfirm({ row, next: !row.isEnabled, descendants: row.descendantsCount })}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </Card>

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

      {addLevel && (
        <p className="mt-3 text-[13px] text-muted">
          {x(
            "কোনো একটিতে ক্লিক করলে তার ভেতরের লেভেল দেখাবে। ভেতরে কিছু না থাকলেও ঢোকা যায়।",
            "Click one to see the level inside it. You can open one even when it is empty.",
          )}
        </p>
      )}

      {/* Create / edit modal */}
      {form && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setForm(null)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-4 w-full sm:w-[440px]">
            <h3 className="font-serif font-bold text-[19px]">
              {form.mode === "create"
                ? addLevel
                  ? x(
                      `${x(LEVEL_LABEL[addLevel][0], LEVEL_LABEL[addLevel][1])} যোগ করুন`,
                      `Add ${LEVEL_LABEL[addLevel][1]}`,
                    )
                  : x("যোগ করুন", "Add")
                : x("নাম বদলান", "Rename")}
            </h3>
            <div className="grid gap-3">
              <Field label={x("নাম (বাংলা)", "Name (Bangla)")}>
                <input
                  value={form.nameBn}
                  onChange={(e) => setForm({ ...form, nameBn: e.target.value })}
                  placeholder={x("যেমন: কাচিঝুলি", "e.g. Kachijhuli")}
                  className="w-full h-11 px-3 rounded-[8px] bg-surface border border-line outline-none focus:border-accent text-[15px]"
                />
              </Field>
              <Field label={x("নাম (English)", "Name (English)")}>
                <input
                  value={form.nameEn}
                  onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                  placeholder="e.g. Kachijhuli"
                  className="w-full h-11 px-3 rounded-[8px] bg-surface border border-line outline-none focus:border-accent text-[15px]"
                />
              </Field>
            </div>
            {formError && (
              <p className="text-[13px] text-bad">
                {x(
                  "দুটি নামই দিতে হবে। সংরক্ষণ করা যায়নি।",
                  "Both names are required. Could not save.",
                )}
              </p>
            )}
            <div className="flex gap-2 justify-end">
              <Btn v="secondary" onClick={() => setForm(null)}>
                {x("বাতিল", "Cancel")}
              </Btn>
              <Btn
                st={formBusy ? "disabled" : "default"}
                onClick={() => void submitForm()}
              >
                {formBusy
                  ? x("চলছে…", "Working…")
                  : form.mode === "create"
                    ? x("যোগ করুন", "Add")
                    : x("সংরক্ষণ করুন", "Save")}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* Delete modal (hidden while the TOTP modal is open; the
          target row and the force checkbox stay as the user set
          them, so the retry deletes exactly what was confirmed) */}
      {del && !totpRetry && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setDel(null)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-4 w-full sm:w-[440px]">
            <h3 className="font-serif font-bold text-[19px]">
              {x("মুছে ফেলবেন?", "Delete this?")}
            </h3>
            <p className="text-[14px] text-muted">
              <b className="text-ink">{x(del.nameBn, del.nameEn)}</b>
              {del.childrenCount > 0
                ? x(
                    ` এর ভেতরে ${del.childrenCount}টি এলাকা আছে। এগুলো না মুছে এটি মোছা যাবে না।`,
                    ` has ${del.childrenCount} areas inside. It cannot be deleted without removing them.`,
                  )
                : x(" মুছে ফেললে আর ফেরত আসবে না।", " This cannot be undone.")}
            </p>
            {del.childrenCount > 0 && (
              <label className="flex items-center gap-2 text-[14px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={delForce}
                  onChange={(e) => setDelForce(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                {x(
                  `ভেতরের ${del.childrenCount}টি এলাকাসহ সব মুছে ফেলুন`,
                  `Delete everything inside too (${del.childrenCount})`,
                )}
              </label>
            )}
            <div className="flex gap-2 justify-end">
              <Btn v="secondary" onClick={() => setDel(null)}>
                {x("বাতিল", "Cancel")}
              </Btn>
              <Btn
                v="danger"
                st={delBusy || (del.childrenCount > 0 && !delForce) ? "disabled" : "default"}
                onClick={() => void submitDelete()}
              >
                {delBusy ? x("চলছে…", "Working…") : x("মুছে ফেলুন", "Delete")}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* TOTP check for the delete: after a correct code the same
          delete (same row, same force choice) runs once. Closing
          it brings the delete confirm back. */}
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

      {/* Confirmation modal */}
      {confirm && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <button
            type="button"
            aria-label={x("বন্ধ", "Close")}
            onClick={() => setConfirm(null)}
            className="absolute inset-0 bg-ink/45"
          />
          <div className="relative bg-surface border border-line rounded-lg shadow-xl p-5 grid gap-4 w-full sm:w-[440px]">
            <h3 className="font-serif font-bold text-[19px]">
              {confirm.next
                ? x("এলাকাটি চালু করবেন?", "Enable this area?")
                : x("এলাকাটি বন্ধ করবেন?", "Disable this area?")}
            </h3>
            <p className="text-[14px] text-muted">
              <b className="text-ink">{x(confirm.row.nameBn, confirm.row.nameEn)}</b>
              {confirm.next
                ? x(
                    " চালু হলে এটি আবার সব জায়গায় দেখাবে। উপরের লেভেল বন্ধ থাকলে অবশ্য এটি তখনো লুকানো থাকবে।",
                    " will show everywhere again. If a parent level is off, it stays hidden until the parent is on.",
                  )
                : x(
                    ` বন্ধ হলে এটি এবং এর ভেতরের ${confirm.descendants}টি এলাকা সব জায়গায় লুকিয়ে যাবে — পাবলিক পিকার, অনবোর্ডিং ও পোস্ট ফ্লোতে আর আসবে না। ডাটা মুছবে না, পরে আবার চালু করা যাবে।`,
                    ` will hide it and its ${confirm.descendants} inner areas everywhere — they will no longer appear in public pickers, onboarding or the post flow. Nothing is deleted; it can be enabled again later.`,
                  )}
            </p>
            <div className="flex gap-2 justify-end">
              <Btn v="secondary" onClick={() => setConfirm(null)}>
                {x("বাতিল", "Cancel")}
              </Btn>
              <Btn
                v={confirm.next ? "primary" : "danger"}
                st={toggling ? "disabled" : "default"}
                onClick={() => void doToggle()}
              >
                {toggling
                  ? x("চলছে…", "Working…")
                  : confirm.next
                    ? x("চালু করুন", "Enable")
                    : x("বন্ধ করুন", "Disable")}
              </Btn>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-4 inset-x-0 z-50 flex justify-center pointer-events-none px-4">
          <div className="flex items-center gap-2 px-4 h-11 rounded-lg bg-ink text-bg shadow-lg text-[14px]">
            <Icon n="CircleCheck" s={18} />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
