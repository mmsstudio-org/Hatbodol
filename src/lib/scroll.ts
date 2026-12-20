// HatBadal — smooth scrolling helpers.
// Anchor jumps glide instead of teleporting, unless the user
// prefers reduced motion, in which case they jump instantly.

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function smoothBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? "auto" : "smooth";
}

/** Smooth-scroll an element into view (instant under reduced motion). */
export function scrollToId(id: string): void {
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: smoothBehavior(), block: "start" });
}

/**
 * Click handler for same-page anchor links. A plain href="#id" does
 * nothing once that hash is already in the URL (the user scrolled
 * away and clicks again), so scroll directly on every click and
 * keep the hash in the URL by hand.
 */
export function anchorScrollHandler(id: string) {
  return (e: { preventDefault: () => void }) => {
    e.preventDefault();
    window.history.replaceState(null, "", `#${id}`);
    scrollToId(id);
  };
}
