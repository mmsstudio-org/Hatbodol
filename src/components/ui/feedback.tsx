"use client";

import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { useModalA11y } from "./use-modal-a11y";
import { useOverlayExit } from "./use-overlay";
import { cx } from "./base";
import { SkeletonBlock, SkeletonCard, SkeletonText } from "./skeleton";

export function Banner({
  t = "warn",
  icon,
  title,
  children,
}: {
  t?: "warn" | "bad" | "info" | "ok";
  icon?: string;
  title?: string;
  children?: ReactNode;
}) {
  const m = {
    warn: ["bg-warn-s border-warn-b text-ink", "TriangleAlert", "text-warn"],
    bad: ["bg-bad-s border-bad-b text-ink", "OctagonAlert", "text-bad"],
    info: ["bg-info-s border-info-b text-ink", "Info", "text-info"],
    ok: ["bg-ok-s border-ok-b text-ink", "CircleCheck", "text-ok"],
  }[t];
  return (
    <div
      className={cx("flex gap-3 p-3 rounded-lg border text-[14px]", m[0])}
      role="alert"
    >
      <Icon n={icon || m[1]} c={cx("shrink-0 mt-0.5", m[2])} />
      <div>
        {title && <div className="font-semibold">{title}</div>}
        <div className="leading-snug">{children}</div>
      </div>
    </div>
  );
}

export const Modal = ({
  title,
  sub,
  children,
  foot,
  w = "max-w-md",
  onClose,
  closeLabel = "Close",
}: {
  title: string;
  sub?: string;
  children: ReactNode;
  foot?: ReactNode;
  w?: string;
  onClose: () => void;
  closeLabel?: string;
}) => {
  const { closing, requestClose } = useOverlayExit(onClose);
  const { ref, titleId, dialogProps } = useModalA11y(requestClose);
  // Fixed header + fixed footer, only the body scrolls (fix batch
  // 5 addition): the card never grows past the viewport, so at
  // small heights the title and action buttons stay visible and
  // the middle scrolls internally instead of the whole window.
  return (
    <div
      ref={ref}
      {...dialogProps}
      className={cx(
        "w-full bg-surface border border-line rounded-xl shadow-xl",
        "flex flex-col max-h-[calc(100dvh-2rem)]",
        closing ? "panel-exit" : "panel-enter",
        w,
      )}
    >
      <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-line shrink-0">
        <span className="grid gap-0.5 min-w-0">
          <h3 id={titleId} className="font-serif font-bold text-[17px] leading-tight">
            {title}
          </h3>
          {sub && <span className="text-[12.5px] text-muted leading-snug">{sub}</span>}
        </span>
        <button
          type="button"
          aria-label={closeLabel}
          title={closeLabel}
          onClick={requestClose}
          className="w-11 h-11 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
        >
          <Icon n="X" c="text-muted" />
        </button>
      </div>
      <div className="p-5 grid gap-4 overflow-y-auto min-h-0">{children}</div>
      {foot && (
        <div className="flex justify-end gap-2 px-5 py-3 border-t border-line shrink-0">
          {foot}
        </div>
      )}
    </div>
  );
};

export const Sheet = ({
  title,
  children,
  foot,
  onClose,
  closeLabel = "Close",
}: {
  title: string;
  children: ReactNode;
  foot?: ReactNode;
  onClose: () => void;
  closeLabel?: string;
}) => {
  const { closing, requestClose } = useOverlayExit(onClose);
  const { ref, titleId, dialogProps } = useModalA11y(requestClose);
  return (
    <div
      ref={ref}
      {...dialogProps}
      className={cx(
        "w-full bg-surface border border-line rounded-t-2xl shadow-xl",
        closing ? "sheet-exit" : "sheet-enter",
      )}
    >
      <div className="w-10 h-1 rounded-full bg-line mx-auto mt-2" />
      <div className="flex items-center justify-between px-4 h-12">
        <h3 id={titleId} className="font-serif font-bold text-[17px]">
          {title}
        </h3>
        <button
          type="button"
          aria-label={closeLabel}
          title={closeLabel}
          onClick={requestClose}
          className="w-11 h-11 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
        >
          <Icon n="X" c="text-muted" />
        </button>
      </div>
      <div className="px-4 pb-4 grid gap-3">{children}</div>
      {foot && <div className="px-4 py-3 border-t border-line">{foot}</div>}
    </div>
  );
};

export const Empty = ({
  icon = "BookOpen",
  title,
  text,
  action,
}: {
  icon?: string;
  title: string;
  text: string;
  action?: ReactNode;
}) => (
  <div className="border border-dashed border-line rounded-lg p-6 sm:p-8 text-center grid gap-2 justify-items-center bg-surface">
    <span className="w-12 h-12 rounded-full bg-surface2 grid place-items-center text-muted">
      <Icon n={icon} s={24} />
    </span>
    <div className="font-serif font-bold text-[17px]">{title}</div>
    <p className="text-[14px] text-muted sm:w-2/3 lg:w-1/2">{text}</p>
    {action}
  </div>
);

export const Skeleton = ({ card }: { card?: boolean }) =>
  card ? (
    <SkeletonCard />
  ) : (
    <div className="grid gap-2" aria-hidden>
      <SkeletonText lines={2} />
      <SkeletonBlock className="h-4 w-1/2" />
    </div>
  );
