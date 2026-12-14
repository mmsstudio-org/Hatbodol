"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { cx, ring } from "./base";
import type { St } from "./types";

export const Chip = ({
  children,
  on: initialOn,
  icon,
  st = "default",
  kind = "filter",
  onClick,
}: {
  children: ReactNode;
  on?: boolean;
  icon?: string;
  st?: St;
  kind?: "filter" | "category";
  onClick?: () => void;
}) => {
  const [on, setOn] = useState(!!initialOn);
  const active = initialOn ?? on;
  return (
    <button
      type="button"
      disabled={st === "disabled"}
      onClick={() => {
        setOn((v) => !v);
        onClick?.();
      }}
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-3 min-h-11 text-[13px] border whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
        active
          ? "bg-accent text-accent-c border-accent"
          : kind === "category"
            ? "bg-accent-s text-accent border-transparent"
            : "bg-surface text-ink border-line",
        st === "hover" && !active && "bg-surface2",
        ring(st),
      )}
    >
      {icon && <Icon n={icon} s={14} />}
      {children}
    </button>
  );
};

export const Switch = ({
  on,
  st = "default",
  loading = false,
  ariaLabel,
  onChange,
}: {
  on?: boolean;
  st?: St;
  loading?: boolean;
  ariaLabel?: string;
  onChange?: (v: boolean) => void;
}) => {
  const [internal, setInternal] = useState(!!on);
  const controlled = onChange !== undefined;
  const v = controlled ? !!on : internal;
  return (
    <button
      type="button"
      role="switch"
      aria-label={ariaLabel}
      aria-checked={loading ? undefined : v}
      aria-busy={loading || undefined}
      disabled={loading || st === "disabled"}
      onClick={() => {
        if (!controlled) setInternal(!v);
        onChange?.(!v);
      }}
      className={cx(
        "grid min-w-11 min-h-11 shrink-0 place-items-center cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
        ring(st),
      )}
    >
      <span
        className={cx(
          "flex w-11 h-6 items-center justify-start rounded-full p-0.5 transition-colors",
          loading ? "skeleton-shimmer bg-line" : v ? "bg-accent" : "bg-line",
        )}
      >
        <span
          className={cx(
            "block w-5 h-5 shrink-0 rounded-full bg-surface ring-1 ring-ink/25 transition-transform",
            loading ? "opacity-0" : v ? "translate-x-5" : "translate-x-0",
          )}
        />
      </span>
    </button>
  );
};

export const Radio = ({
  label,
  on,
  st = "default",
}: {
  label: string;
  on?: boolean;
  st?: St;
}) => {
  const [v, setV] = useState(!!on);
  return (
    <button
      type="button"
      disabled={st === "disabled"}
      onClick={() => setV(true)}
      className={cx(
        "flex items-center gap-2 min-h-[44px] cursor-pointer text-left disabled:opacity-45",
      )}
    >
      <span
        className={cx(
          "w-5 h-5 rounded-full border grid place-items-center",
          v ? "border-accent" : "border-muted",
          ring(st),
        )}
      >
        {v && <span className="w-2.5 h-2.5 rounded-full bg-accent" />}
      </span>
      <span className="text-[15px]">{label}</span>
    </button>
  );
};
