"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { cx, P } from "./base";
import type { St } from "./types";

const fieldBorder = (s: St) =>
  s === "error"
    ? "border-bad"
    : s === "focus"
      ? "border-accent ring-2 ring-accent/30"
      : s === "hover"
        ? "border-muted"
        : "border-line";

export function Field({
  label,
  hint,
  err,
  children,
}: {
  label?: string;
  hint?: string;
  err?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-[13px] font-medium mb-1">{label}</span>
      {children}
      {err ? (
        <span className="flex items-center gap-1 text-[13px] text-bad mt-1">
          <Icon n="CircleAlert" s={14} />
          {err}
        </span>
      ) : hint ? (
        <span className="block text-[13px] text-muted mt-1">{hint}</span>
      ) : null}
    </label>
  );
}

export const Input = ({
  ph,
  val,
  st = "default",
  icon,
}: {
  ph?: string;
  val?: string;
  st?: St;
  icon?: string;
}) => (
  <div
    className={cx(
      "flex items-center gap-2 h-11 px-3 rounded-lg bg-surface border",
      fieldBorder(st),
      st === "disabled" && "opacity-45 bg-surface2",
    )}
  >
    {icon && <Icon n={icon} s={18} c="text-muted" />}
    <input
      disabled={st === "disabled"}
      defaultValue={val}
      placeholder={ph}
      className="flex-1 bg-transparent outline-none min-w-0 text-[15px] placeholder:text-muted"
    />
  </div>
);

export function TextArea({
  ph,
  max = 300,
  st = "default",
}: {
  ph?: string;
  max?: number;
  st?: St;
}) {
  const [v, setV] = useState("");
  return (
    <div>
      <textarea
        value={v}
        onChange={(e) => setV(e.target.value.slice(0, max))}
        disabled={st === "disabled"}
        placeholder={ph}
        rows={3}
        className={cx(
          "w-full p-3 rounded-lg bg-surface border outline-none text-[15px] placeholder:text-muted resize-none",
          fieldBorder(st),
          st === "disabled" && "opacity-45",
        )}
      />
      <div className="text-right text-[12px] text-muted">
        <P v={v.length} />/<P v={max} />
      </div>
    </div>
  );
}

export const Select = ({ val, st = "default" }: { val: string; st?: St }) => (
  <button
    type="button"
    disabled={st === "disabled"}
    className={cx(
      "w-full flex items-center justify-between h-11 px-3 rounded-lg bg-surface border text-left cursor-pointer",
      fieldBorder(st),
      st === "disabled" && "opacity-45",
    )}
  >
    <span className="text-[15px]">{val}</span>
    <Icon n="ChevronDown" s={18} c="text-muted" />
  </button>
);

export function NativeSelect({
  value,
  onChange,
  options,
  className,
  ariaLabel,
  disabled = false,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
  /** Shown while nothing is selected, so the select is never blank. */
  placeholder?: string;
}) {
  return (
    <div className={cx("relative", className)}>
      <select
        aria-label={ariaLabel}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-11 pl-3 pr-9 rounded-lg bg-surface border border-line text-[15px] outline-none cursor-pointer appearance-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Icon
        n="ChevronDown"
        s={18}
        c="text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
      />
    </div>
  );
}
