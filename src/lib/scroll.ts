// HatBodol — smooth scrolling helpers.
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
