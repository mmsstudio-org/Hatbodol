"use client";

import { useState } from "react";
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

// Shows the user's photo when one exists (Google profile photo),
// otherwise the first letter of the name, as before. A photo that
// fails to load falls back to the letter at the same size, so the
// layout never shifts.
export const Avatar = ({
  n,
  s = 36,
  img,
}: {
  n: string;
  s?: number;
  img?: string | null;
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (img && failedSrc !== img) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={img}
        alt=""
        width={s}
        height={s}
        style={{ width: s, height: s }}
        className="rounded-full object-cover shrink-0"
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(img)}
      />
    );
  }
  return (
    <span
      style={{ width: s, height: s, fontSize: Math.max(13, Math.round(s * 0.4)) }}
      className="rounded-full bg-accent-s text-accent grid place-items-center font-semibold shrink-0 leading-none"
    >
      {n[0]}
    </span>
  );
};
