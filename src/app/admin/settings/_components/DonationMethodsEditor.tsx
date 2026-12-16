// HatBodol — donation payment methods editor (Site Settings).
// A dynamic list: each row has a label (bKash, Nagad, Rocket…), a
// number and an optional account name. Rows can be added, removed
// and reordered. The value is one JSON string, saved through the
// normal settings PATCH like any other setting.

"use client";

import { useState } from "react";
import { num, useLang, useT2 } from "@/lib/i18n";
import { Icon } from "@/components/ui";
import {
  DEFAULT_DONATION_METHODS,
  donationMethodsJson,
  parseDonationMethods,
  type DonationMethod,
} from "@/lib/donation-methods-shared";

const MAX_METHODS = 10;

export default function DonationMethodsEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (json: string) => void;
}) {
  const x = useT2();
  const lang = useLang();
  // Local list state, so raw typing survives: a trailing space
  // while writing "বিকাশ / নগদ" and a brand-new empty row both
  // stay on screen. The emitted JSON is trimmed (donationMethodsJson),
  // so trimming happens for the saved value only, never mid-typing.
  // Resyncs only when the stored value changes from outside this
  // editor, for example after a save reload. Same pattern as
  // MeetupPointsEditor.
  const initial = (raw: string): DonationMethod[] => {
    const parsed = parseDonationMethods(raw);
    return parsed.length > 0 ? parsed : DEFAULT_DONATION_METHODS;
  };
  const [list, setList] = useState<DonationMethod[]>(() => initial(value));
  const [lastEmitted, setLastEmitted] = useState<string | null>(null);
  const [syncedValue, setSyncedValue] = useState(value);
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (value !== lastEmitted) {
      setList(initial(value));
    }
  }

  const update = (next: DonationMethod[]) => {
    setList(next);
    const json = donationMethodsJson(next);
    setLastEmitted(json);
    onChange(json);
  };
  const setField = (
    i: number,
    field: "label" | "number" | "name",
    v: string,
  ) => {
    update(list.map((m, j) => (j === i ? { ...m, [field]: v } : m)));
  };
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    const tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
    update(next);
  };
  const remove = (i: number) =>
    update(list.filter((_, j) => j !== i));
  const add = () => {
    if (list.length >= MAX_METHODS) return;
    update([...list, { label: "", number: "" }]);
  };

  return (
    <div className="grid gap-2">
      <span className="text-[13px] font-medium">
        {x("পেমেন্ট মাধ্যম", "Payment methods")}
      </span>
      {list.length === 0 && (
        <p className="rounded-lg border border-dashed border-line bg-surface2 px-3 py-2 text-[13px] text-muted">
          {x(
            "কোনো মাধ্যম নেই। নিচের বাটনে নতুন মাধ্যম যোগ করুন।",
            "No methods yet. Add one with the button below.",
          )}
        </p>
      )}
      {list.map((m, i) => (
        <div
          key={i}
          className="rounded-lg border border-line bg-surface2 p-3 grid gap-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold">
              {x(`মাধ্যম ${num(i + 1, lang)}`, `Method ${i + 1}`)}
            </span>
            <span className="flex items-center gap-0.5">
              <button
                type="button"
                aria-label={x("উপরে", "Move up")}
                disabled={i === 0}
                onClick={() => move(i, -1)}
                className="w-8 h-8 grid place-items-center rounded-[6px] hover:bg-surface disabled:opacity-40 cursor-pointer"
              >
                <Icon n="ChevronUp" s={16} />
              </button>
              <button
                type="button"
                aria-label={x("নিচে", "Move down")}
                disabled={i === list.length - 1}
                onClick={() => move(i, 1)}
                className="w-8 h-8 grid place-items-center rounded-[6px] hover:bg-surface disabled:opacity-40 cursor-pointer"
              >
                <Icon n="ChevronDown" s={16} />
              </button>
              <button
                type="button"
                aria-label={x("মুছে ফেলুন", "Remove")}
                onClick={() => remove(i)}
                className="w-8 h-8 grid place-items-center rounded-[6px] text-bad hover:bg-surface cursor-pointer"
              >
                <Icon n="Trash2" s={16} />
              </button>
            </span>
          </div>
          <input
            value={m.label}
            onChange={(e) => setField(i, "label", e.target.value)}
            placeholder="bKash / Nagad / Rocket"
            aria-label={x("মাধ্যমের নাম", "Method name")}
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          <input
            value={m.number}
            onChange={(e) => setField(i, "number", e.target.value)}
            placeholder="01XXXXXXXXX"
            inputMode="tel"
            aria-label={x("নম্বর", "Number")}
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          <input
            value={m.name ?? ""}
            onChange={(e) => setField(i, "name", e.target.value)}
            placeholder={x("অ্যাকাউন্টের নাম (ঐচ্ছিক)", "Account name (optional)")}
            aria-label={x("অ্যাকাউন্টের নাম", "Account name")}
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </div>
      ))}
      <button
        type="button"
        disabled={list.length >= MAX_METHODS}
        onClick={add}
        className="h-11 px-3 rounded-lg border border-dashed border-line bg-surface inline-flex items-center justify-center gap-2 text-[14px] font-medium hover:border-accent disabled:opacity-45 cursor-pointer"
      >
        <Icon n="Plus" s={16} />
        {x("মাধ্যম যোগ করুন", "Add a method")}
      </button>
      <p className="text-[12px] text-muted">
        {x(
          "নম্বর খালি থাকলে সেই মাধ্যম সাপোর্ট পাতায় দেখাবে না।",
          "A method with no number is not shown on the support page.",
        )}
      </p>
    </div>
  );
}
