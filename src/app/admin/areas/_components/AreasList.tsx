// HatBodol — admin Areas breadcrumb, search and list.

"use client";

import { num } from "@/lib/i18n";
import { Btn, Icon, Switch, SkeletonTable } from "@/components/ui";
import { Card } from "@/app/admin/_components/AdminUI";
import { LEVEL_LABEL } from "./areas-shared";
import type { useAdminAreas } from "./useAdminAreas";

export default function AreasList({
  a,
}: {
  a: ReturnType<typeof useAdminAreas>;
}) {
  const {
    x, lang, isSuperAdmin, parentId, breadcrumb, goCrumb,
    qInput, setQInput, submitSearch, loading, error, items,
    addLevel, setForm, drill, setDel, setDelForce, setConfirm,
  } = a;
  return (
    <>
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
    <SkeletonTable rows={6} columns={4} label={x("এলাকা লোড হচ্ছে", "Loading areas")} className="rounded-none border-0" />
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
                  ` · ${num(row.childrenCount, lang)} ${x("টি ভেতরের", "inside")}`}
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
    </>
  );
}
