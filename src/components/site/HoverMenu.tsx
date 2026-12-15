"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/components/ui/use-overlay";
import { Icon } from "@/components/ui";

export function useHoverMenu() {
  const [open, setOpen] = useState(false);
  // Exit animation: the menu stays mounted, sliding/fading out,
  // and only unmounts after the transition.
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (open) {
      const mount = setTimeout(() => setMounted(true), 0);
      const show = setTimeout(() => setVisible(true), 20);
      return () => {
        clearTimeout(mount);
        clearTimeout(show);
      };
    }
    const hide = setTimeout(() => setVisible(false), 0);
    const unmount = setTimeout(
      () => setMounted(false),
      prefersReducedMotion() ? 0 : 200,
    );
    return () => {
      clearTimeout(hide);
      clearTimeout(unmount);
    };
  }, [open]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const show = () => {
    cancel();
    setOpen(true);
  };
  const hideSoon = () => {
    cancel();
    timer.current = setTimeout(() => setOpen(false), 160);
  };
  return { open, mounted, visible, setOpen, show, hideSoon, cancel };
}

export function MenuItem({
  href,
  icon,
  label,
  onClick,
  danger,
}: {
  href: string;
  icon: string;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`h-10 px-3 rounded-[6px] flex items-center gap-3 text-[14px] hover:bg-surface2 ${
        danger ? "text-bad" : "text-ink"
      }`}
    >
      <Icon n={icon} s={17} />
      <span className="flex-1">{label}</span>
    </Link>
  );
}
