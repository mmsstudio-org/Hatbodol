"use client";

import type { ReactNode } from "react";
import GoogleIcon from "./GoogleIcon";

export default function GoogleButton({
  children,
  onClick,
  loading,
}: {
  children: ReactNode;
  onClick: () => void;
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="inline-flex items-center justify-center gap-2.5 h-12 rounded-[6px] border border-line bg-surface font-semibold text-[15px] hover:bg-surface2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
    >
      <GoogleIcon size={18} />
      {children}
    </button>
  );
}
