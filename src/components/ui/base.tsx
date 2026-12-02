"use client";

import { useLang, num, fix } from "@/lib/i18n";
import type { St } from "./types";

export const cx = (...a: (string | false | undefined)[]) =>
  a.filter(Boolean).join(" ");

export const ring = (s: St) =>
  s === "focus" ? "outline-2 outline-offset-2 outline-accent" : "";

export const P = ({ v }: { v: string | number }) => {
  const l = useLang();
  return <>{num(v, l)}</>;
};

export const Tx = ({ bn, en }: { bn: string; en?: string }) => {
  const l = useLang();
  return <>{fix(l === "bn" || !en ? bn : en, l)}</>;
};

export const Avatar = ({ n, s = 36 }: { n: string; s?: number }) => (
  <span
    style={{ width: s, height: s }}
    className="rounded-full bg-accent-s text-accent grid place-items-center font-semibold shrink-0 text-[14px]"
  >
    {n[0]}
  </span>
);
