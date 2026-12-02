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
        "inline-flex items-center gap-1 rounded-full px-3 h-8 text-[13px] border whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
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
  onChange,
}: {
  on?: boolean;
  st?: St;
  onChange?: (v: boolean) => void;
}) => {
  const [internal, setInternal] = useState(!!on);
  const controlled = onChange !== undefined;
  const v = controlled ? !!on : internal;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={v}
      disabled={st === "disabled"}
      onClick={() => {
        if (!controlled) setInternal(!v);
        onChange?.(!v);
      }}
      className={cx(
        "w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer disabled:opacity-45",
        v ? "bg-accent" : "bg-line",
        ring(st),
      )}
    >
      <span
        className={cx(
          "block w-5 h-5 rounded-full bg-white transition-transform",
          v && "translate-x-5",
        )}
      />
    </button>
  );
};

export const Check = ({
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
    <label
      role="checkbox"
      aria-checked={v}
      onClick={(e) => {
        e.preventDefault();
        setV((prev) => !prev);
      }}
      className={cx(
        "flex items-center gap-2 min-h-[44px] cursor-pointer",
        st === "disabled" && "opacity-45",
      )}
    >
      <span
        className={cx(
          "w-5 h-5 shrink-0 rounded-[4px] border grid place-items-center",
          v
            ? "bg-accent border-accent text-accent-c"
            : st === "error"
              ? "border-bad"
              : "border-muted bg-surface",
          ring(st),
        )}
      >
        {v && <Icon n="Check" s={14} />}
      </span>
      <span className="text-[15px]">{label}</span>
    </label>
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
