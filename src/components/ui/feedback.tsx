"use client";

import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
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

type RequestClose = (afterClose?: () => void) => void;

/** Footer Cancel/Close buttons (secondary/ghost Btn) close
 *  through the exit animation instead of unmounting at once;
 *  their own handler still runs after the exit. Primary and
 *  danger actions are left alone: they may fail and keep the
 *  modal open. */
function animateCancelButtons(
  node: ReactNode,
  requestClose: RequestClose,
): ReactNode {
  return Children.map(node, (child) => {
    if (!isValidElement(child)) return child;
    const el = child as ReactElement<Record<string, unknown>>;
    const props = el.props;
    if (
      (props.v === "secondary" || props.v === "ghost") &&
      typeof props.onClick === "function"
    ) {
      const original = props.onClick as () => void;
      return cloneElement(el, {
        onClick: () => requestClose(original),
      });
    }
    if (props.children) {
      return cloneElement(el, {
        children: animateCancelButtons(props.children as ReactNode, requestClose),
      });
    }
    return child;
  });
}

/** Transparent click layer behind a Modal/Sheet card. The
 *  caller's wrapper paints the dark backdrop; this layer sits
 *  above it so a backdrop click runs the exit animation
 *  instead of the wrapper unmounting the card immediately. */
function BackdropClickLayer({
  closing,
  closeLabel,
  requestClose,
}: {
  closing: boolean;
  closeLabel: string;
  requestClose: RequestClose;
}) {
  return (
    <button
      type="button"
      aria-label={closeLabel}
      tabIndex={-1}
      onClick={() => requestClose()}
      className={cx(
        "fixed inset-0 z-0 cursor-default",
        closing && "pointer-events-none",
      )}
    />
  );
}

/**
 * Shared overlay for custom panels that are not the Modal
 * component: dark backdrop fades in and out, the panel slides
 * up (from the bottom edge with `bottomSheet`), Escape and
 * backdrop click run the exit before the parent unmounts.
 * Children may be a render prop receiving requestClose for
 * Cancel buttons inside the panel.
 */
export function AnimatedOverlay({
  onClose,
  closeLabel = "Close",
  className = "grid place-items-center p-4",
  backdropClassName = "bg-black/50",
  panelClassName = "",
  bottomSheet = false,
  children,
}: {
  onClose: () => void;
  closeLabel?: string;
  className?: string;
  backdropClassName?: string;
  panelClassName?: string;
  bottomSheet?: boolean;
  children: ReactNode | ((requestClose: RequestClose) => ReactNode);
}) {
  const { closing, requestClose } = useOverlayExit(onClose);
  const { ref, onKeyDown } = useModalA11y(requestClose);
  return (
    <div
      className={cx(
        "overlay-enter fixed inset-0 z-50",
        closing && "overlay-exit",
        className,
      )}
    >
      <button
        type="button"
        aria-label={closeLabel}
        tabIndex={-1}
        onClick={() => requestClose()}
        className={cx("absolute inset-0", backdropClassName)}
      />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        onKeyDown={onKeyDown}
        className={cx(
          "relative",
          bottomSheet
            ? closing
              ? "bottom-panel-exit"
              : "bottom-panel-enter"
            : closing
              ? "panel-exit"
              : "panel-enter",
          panelClassName,
        )}
      >
        {typeof children === "function" ? children(requestClose) : children}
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
  overlay = false,
}: {
  title: string;
  sub?: string;
  children: ReactNode;
  foot?: ReactNode;
  w?: string;
  onClose: () => void;
  closeLabel?: string;
  /** Render the dark backdrop + centring too, for callers that
   *  do not wrap the Modal in their own overlay div. */
  overlay?: boolean;
}) => {
  const { closing, requestClose } = useOverlayExit(onClose);
  const { ref, titleId, dialogProps } = useModalA11y(requestClose);
  // Fixed header + fixed footer, only the body scrolls (fix batch
  // 5 addition): the card never grows past the viewport, so at
  // small heights the title and action buttons stay visible and
  // the middle scrolls internally instead of the whole window.
  const card = (
    <>
      <BackdropClickLayer
        closing={closing}
        closeLabel={closeLabel}
        requestClose={requestClose}
      />
      <div
        ref={ref}
        {...dialogProps}
        className={cx(
          "relative z-10 mx-auto w-full bg-surface border border-line rounded-xl shadow-xl",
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
          onClick={() => requestClose()}
          className="w-11 h-11 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
        >
          <Icon n="X" c="text-muted" />
        </button>
      </div>
        <div className="p-5 grid gap-4 overflow-y-auto min-h-0">{children}</div>
        {foot && (
          <div className="flex justify-end gap-2 px-5 py-3 border-t border-line shrink-0">
            {animateCancelButtons(foot, requestClose)}
          </div>
        )}
      </div>
    </>
  );
  if (!overlay) return card;
  return (
    <div
      className={cx(
        "overlay-enter fixed inset-0 z-50 grid place-items-center p-4",
        closing && "overlay-exit",
      )}
    >
      <div aria-hidden className="absolute inset-0 bg-black/50" />
      <div className="relative w-full max-w-md">{card}</div>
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
    <>
      <BackdropClickLayer
        closing={closing}
        closeLabel={closeLabel}
        requestClose={requestClose}
      />
      <div
        ref={ref}
        {...dialogProps}
        className={cx(
          "relative z-10 w-full bg-surface border border-line rounded-t-2xl shadow-xl",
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
          onClick={() => requestClose()}
          className="w-11 h-11 grid place-items-center rounded-[6px] hover:bg-surface2 cursor-pointer shrink-0"
        >
          <Icon n="X" c="text-muted" />
        </button>
      </div>
        <div className="px-4 pb-4 grid gap-3">{children}</div>
        {foot && (
          <div className="px-4 py-3 border-t border-line">
            {animateCancelButtons(foot, requestClose)}
          </div>
        )}
      </div>
    </>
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
