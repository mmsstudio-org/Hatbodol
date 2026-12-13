"use client";

import { useEffect, useState } from "react";
import { useLang, useSetLang, useT2 } from "@/lib/i18n";
import { useTheme, type Theme } from "@/components/providers";
import { Icon } from "@/components/icons";
import { cx, P } from "./base";

export function Tabs({
  items,
  active = 0,
  counts,
  onChange,
}: {
  items: string[];
  active?: number;
  counts?: number[];
  onChange?: (i: number) => void;
}) {
  const [a, setA] = useState(active);
  return (
    <div className="flex border-b border-line overflow-x-auto">
      {items.map((t, i) => (
        <button
          type="button"
          key={t}
          onClick={() => {
            setA(i);
            onChange?.(i);
          }}
          className={cx(
            "h-11 px-4 text-[15px] font-medium whitespace-nowrap border-b-2 -mb-px cursor-pointer",
            a === i
              ? "border-accent text-accent"
              : "border-transparent text-muted hover:text-ink",
          )}
        >
          {t}
          {counts && (
            <span className="ml-1 text-[13px]">
              <P v={counts[i]} />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/**
 * Segmented control with truly equal-width segments: a grid of
 * 1fr columns, so a longer label can never widen its own segment
 * (the old flex row let content min-width push segments apart).
 * Labels truncate inside their segment instead of stretching it.
 */
export function Segmented({
  items,
  active = 0,
  onChange,
}: {
  items: string[];
  active?: number;
  onChange?: (i: number) => void;
}) {
  const [internal, setInternal] = useState(active);
  const a = onChange ? active : internal;
  return (
    <div className="grid w-full grid-flow-col auto-cols-fr p-0.5 rounded-lg bg-surface2 border border-line">
      {items.map((t, i) => (
        <button
          type="button"
          key={t}
          aria-pressed={a === i}
          onClick={() => {
            setInternal(i);
            onChange?.(i);
          }}
          className={cx(
            "min-w-0 min-h-11 px-2 rounded-[6px] text-[14px] font-medium cursor-pointer border truncate",
            a === i
              ? "bg-surface text-ink border-line"
              : "text-muted border-transparent",
          )}
        >
          {t}
        </button>
      ))}
    </div>
  );
}

/**
 * Theme segments are equal width in both shapes: `full` stretches
 * across its card or menu (settings, profile menu), the default
 * shrink-to-fit shape sizes every segment to the widest label
 * (admin header, drawer), so Light/Gray/Dark never differ.
 */
export function ThemeSwitcher({
  value,
  onChange,
  full = false,
}: {
  value?: Theme;
  onChange?: (v: Theme) => void;
  full?: boolean;
}) {
  const { theme, setTheme } = useTheme();
  const x = useT2();
  const [mounted, setMounted] = useState(false);
  // Mark the client as mounted so the persisted theme does not cause a
  // hydration mismatch on the active-state styling.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);
  const current = value ?? (mounted ? theme : "light");
  const change = onChange ?? setTheme;
  const items: [Theme, string, string][] = [
    ["light", "Sun", x("লাইট", "Light")],
    ["gray", "Cloud", x("গ্রে", "Gray")],
    ["dark", "Moon", x("ডার্ক", "Dark")],
  ];
  return (
    <div
      className={cx(
        "grid grid-flow-col auto-cols-fr p-0.5 rounded-lg bg-surface2 border border-line",
        full ? "w-full" : "inline-grid",
      )}
    >
      {items.map(([k, ic, l]) => (
        <button
          type="button"
          key={k}
          aria-pressed={current === k}
          onClick={() => change(k)}
          className={cx(
            "min-w-0 min-h-11 px-2.5 rounded-[6px] text-[13px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer border",
            current === k
              ? "bg-surface text-ink border-line"
              : "text-muted border-transparent",
          )}
        >
          <Icon n={ic} s={15} c="shrink-0" />
          <span className="truncate">{l}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * BN / EN toggle with two equal columns. `full` stretches across
 * the profile menu so both halves match the theme row below it;
 * the default compact shape keeps both halves the same width in
 * headers. Neither half can grow past the other.
 */
export const LangToggle = ({
  lang,
  onChange,
  full = false,
}: {
  lang?: "bn" | "en";
  onChange?: (l: "bn" | "en") => void;
  full?: boolean;
}) => {
  const active = useLang();
  const setLang = useSetLang();
  const current = lang ?? active;
  const change = onChange ?? setLang;
  return (
    <div
      className={cx(
        "grid grid-cols-2 min-h-11 rounded-[6px] border border-line overflow-hidden text-[13px] font-semibold",
        full ? "w-full" : "inline-grid shrink-0",
      )}
    >
      {(["bn", "en"] as const).map((k) => (
        <button
          type="button"
          key={k}
          aria-pressed={current === k}
          onClick={() => change(k)}
          className={cx(
            "min-w-11 min-h-11 px-3 cursor-pointer",
            current === k ? "bg-accent text-accent-c" : "bg-surface text-muted",
          )}
        >
          {k === "bn" ? "BN" : "EN"}
        </button>
      ))}
    </div>
  );
};
