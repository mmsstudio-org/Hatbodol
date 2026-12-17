"use client";

// HatBadal — shared overlay motion for every drawer, sheet and
// modal. One place owns: slide/fade in AND out, keeping the
// panel mounted during its exit, backdrop fade, Escape close,
// body scroll lock without layout jump (scrollbar width is
// compensated with padding), and prefers-reduced-motion (no
// animation, no exit delay). The CSS classes live in
// globals.css (.overlay-*, .panel-*, .drawer-*).

import { useCallback, useEffect, useRef, useState } from "react";

export const OVERLAY_EXIT_MS = 240;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

// Reference-counted so a modal over a drawer does not unlock
// the body early. Padding compensates the removed scrollbar
// so the page behind does not jump sideways.
let lockCount = 0;
let savedOverflow = "";
let savedPaddingRight = "";

export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    if (lockCount === 0) {
      const scrollbar =
        window.innerWidth - document.documentElement.clientWidth;
      savedOverflow = document.body.style.overflow;
      savedPaddingRight = document.body.style.paddingRight;
      document.body.style.overflow = "hidden";
      if (scrollbar > 0) {
        document.body.style.paddingRight = `${scrollbar}px`;
      }
    }
    lockCount += 1;
    return () => {
      lockCount -= 1;
      if (lockCount === 0) {
        document.body.style.overflow = savedOverflow;
        document.body.style.paddingRight = savedPaddingRight;
      }
    };
  }, [active]);
}

/**
 * Exit animation for a modal/sheet whose parent unmounts it on
 * close: requestClose plays the exit first, then calls the
 * parent's onClose. Wire it to the backdrop, the X button,
 * Escape (pass requestClose to useModalA11y) and Cancel
 * buttons, so every close path slides out before unmount.
 * `afterClose` runs once the exit finished (for a Cancel
 * handler that also resets parent state). A second request
 * while closing is ignored.
 */
export function useOverlayExit(onClose: () => void) {
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const requestClose = useCallback((afterClose?: () => void) => {
    if (closingRef.current) return;
    closingRef.current = true;
    if (prefersReducedMotion()) {
      onCloseRef.current();
      afterClose?.();
      return;
    }
    setClosing(true);
    timer.current = setTimeout(() => {
      onCloseRef.current();
      afterClose?.();
    }, OVERLAY_EXIT_MS);
  }, []);

  return { closing, requestClose };
}

/**
 * Mount/visibility state machine for drawers and filter sheets
 * driven by an `open` boolean: mounts closed, slides in on the
 * next frame, slides out on close and only then unmounts.
 * Also owns Escape-to-close and the body scroll lock.
 */
export function useDrawerMount(open: boolean, onClose: () => void) {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (open) {
      const mount = setTimeout(() => setMounted(true), 0);
      const show = setTimeout(
        () => setVisible(true),
        prefersReducedMotion() ? 0 : 20,
      );
      return () => {
        clearTimeout(mount);
        clearTimeout(show);
      };
    }
    const hide = setTimeout(() => setVisible(false), 0);
    const unmount = setTimeout(
      () => setMounted(false),
      prefersReducedMotion() ? 0 : OVERLAY_EXIT_MS + 20,
    );
    return () => {
      clearTimeout(hide);
      clearTimeout(unmount);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useScrollLock(mounted);

  return { mounted, visible };
}
