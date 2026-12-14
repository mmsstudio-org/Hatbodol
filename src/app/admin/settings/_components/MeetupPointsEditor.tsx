// HatBodol — proposal meetup points editor (Site Settings).
// A dynamic list of Bangla + English label pairs, shown as
// tap-to-fill suggestion chips above the free-text meetup input in
// the proposal modal. Rows can be added, removed and reordered.
// The value is one JSON string, saved through the normal settings
// PATCH like any other setting. An empty list is a real choice:
// the modal then shows only the free-text input.

"use client";

import { useState } from "react";
import { num, useLang, useT2 } from "@/lib/i18n";
import { Icon } from "@/components/ui";
import {
  DEFAULT_MEETUP_POINTS,
  MAX_MEETUP_LABEL_LENGTH,
  MAX_MEETUP_POINTS,
  meetupPointsJson,
  parseMeetupPoints,
  type MeetupPoint,
} from "@/lib/meetup-points";

export default function MeetupPointsEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (json: string) => void;
}) {
  const x = useT2();
  const lang = useLang();
  // Local list state, so a half-typed new row stays on screen while
  // editing. It resyncs only when the stored value changes from
  // outside this editor, for example after a save reload.
  const [list, setList] = useState<MeetupPoint[]>(
    () => parseMeetupPoints(value) ?? DEFAULT_MEETUP_POINTS,
  );
  const [lastEmitted, setLastEmitted] = useState<string | null>(null);
  const [syncedValue, setSyncedValue] = useState(value);
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (value !== lastEmitted) {
      setList(parseMeetupPoints(value) ?? DEFAULT_MEETUP_POINTS);
    }
  }

  const update = (next: MeetupPoint[]) => {
    setList(next);
    const json = meetupPointsJson(next);
    setLastEmitted(json);
    onChange(json);
  };
  const setField = (i: number, field: "bn" | "en", v: string) => {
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
  const remove = (i: number) => update(list.filter((_, j) => j !== i));
  const add = () => {
    if (list.length >= MAX_MEETUP_POINTS) return;
    update([...list, { bn: "", en: "" }]);
  };

  return (
    <div className="grid gap-2">
      <span className="text-[13px] font-medium">
        {x("সাক্ষাতের স্থানের পরামর্শ", "Meetup point suggestions")}
      </span>
      {list.length === 0 && (
        <p className="rounded-lg border border-dashed border-line bg-surface2 px-3 py-2 text-[13px] text-muted">
          {x(
            "কোনো পরামর্শ নেই। প্রস্তাবের ফর্মে শুধু নিজে লিখে জায়গা দেওয়ার ঘরটি দেখাবে।",
            "No suggestions. The proposal form will show only the free-text place input.",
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
              {x(
                `জায়গা ${num(i + 1, lang)}`,
                `Place ${i + 1}`,
              )}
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
            value={m.bn}
            maxLength={MAX_MEETUP_LABEL_LENGTH}
            onChange={(e) => setField(i, "bn", e.target.value)}
            placeholder={x("বাংলা নাম, যেমন কলেজ গেট", "Bangla label, e.g. কলেজ গেট")}
            aria-label={x("বাংলা নাম", "Bangla label")}
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
          <input
            value={m.en}
            maxLength={MAX_MEETUP_LABEL_LENGTH}
            onChange={(e) => setField(i, "en", e.target.value)}
            placeholder="English label, e.g. College Gate"
            aria-label={x("English নাম", "English label")}
            className="w-full h-11 px-3 rounded-lg bg-surface border border-line outline-none text-[15px] focus:border-accent"
          />
        </div>
      ))}
      <button
        type="button"
        disabled={list.length >= MAX_MEETUP_POINTS}
        onClick={add}
        className="h-11 px-3 rounded-lg border border-dashed border-line bg-surface inline-flex items-center justify-center gap-2 text-[14px] font-medium hover:border-accent disabled:opacity-45 cursor-pointer"
      >
        <Icon n="Plus" s={16} />
        {x("জায়গা যোগ করুন", "Add a place")}
      </button>
      <p className="text-[12px] text-muted">
        {x(
          "প্রতিটি জায়গার বাংলা ও English দুটি নামই লাগবে। এগুলো প্রস্তাবের ফর্মে পরামর্শ হিসেবে দেখাবে, ক্রেতা চাইলে নিজে লিখে যেকোনো জায়গা দিতে পারবেন।",
          "Each place needs both a Bangla and an English label. They appear as suggestions in the proposal form, and buyers can always type any place themselves.",
        )}
      </p>
    </div>
  );
}
