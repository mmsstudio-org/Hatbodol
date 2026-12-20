"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { cx, ring } from "./base";
import type { St } from "./types";

/* ---------- Buttons ---------- */
export function Btn({
  v = "primary",
  size = "md",
  st = "default",
  icon,
  children,
  full,
  onClick,
  type = "button",
}: {
  v?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  st?: St;
  icon?: string;
  children?: ReactNode;
  full?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  const base = {
    primary: "bg-accent text-accent-c hover:bg-accent-h",
    secondary: "bg-surface text-ink border border-line hover:bg-surface2",
    ghost: "text-accent hover:bg-accent-s",
    danger: "bg-bad text-bad-c hover:brightness-90",
  }[v];
  const hov =
    st === "hover"
      ? {
          primary: "bg-accent-h",
          secondary: "bg-surface2",
          ghost: "bg-accent-s",
          danger: "brightness-90",
        }[v]
      : "";
  const sz = {
    sm: "min-h-11 px-3 text-[13px]",
    md: "h-11 px-4 text-[15px]",
    lg: "h-12 px-6 text-base",
  }[size];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={st === "disabled"}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-[6px] font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed",
        base,
        hov,
        sz,
        full && "w-full",
        ring(st),
      )}
    >
      {icon && <Icon n={icon} s={size === "sm" ? 16 : 18} />}
      {children}
    </button>
  );
}

export function LinkBtn({
  href,
  v = "primary",
  size = "md",
  icon,
  children,
  full,
  className,
  onClick,
}: {
  href: string;
  v?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: string;
  children?: ReactNode;
  full?: boolean;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const base = {
    primary: "bg-accent text-accent-c hover:bg-accent-h",
    secondary: "bg-surface text-ink border border-line hover:bg-surface2",
    ghost: "text-accent hover:bg-accent-s",
    danger: "bg-bad text-bad-c hover:brightness-90",
  }[v];
  const sz = {
    sm: "min-h-11 px-3 text-[13px]",
    md: "h-11 px-4 text-[15px]",
    lg: "h-12 px-6 text-base",
  }[size];
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-[6px] font-semibold whitespace-nowrap transition-colors cursor-pointer",
        base,
        sz,
        full && "w-full",
        className,
      )}
    >
      {icon && <Icon n={icon} s={size === "sm" ? 16 : 18} />}
      {children}
    </Link>
  );
}

export const IconBtn = ({
  n,
  st = "default",
  label,
  badge,
}: {
  n: string;
  st?: St;
  label: string;
  badge?: boolean;
}) => (
  <button
    type="button"
    aria-label={label}
    disabled={st === "disabled"}
    className={cx(
      "relative w-11 h-11 grid place-items-center rounded-[6px] text-ink hover:bg-surface2 disabled:opacity-45 cursor-pointer",
      st === "hover" && "bg-surface2",
      ring(st),
    )}
  >
    <Icon n={n} />
    {badge && (
      <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-bad" />
    )}
  </button>
);
