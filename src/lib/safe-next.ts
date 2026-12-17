// HatBadal — safe ?next= handling for the sign-in flow.
//
// Guest states on auth-required pages link to
// /login?next=<page>. The login screen carries that destination
// through Google sign-in, TOTP and onboarding, then lands the
// user back on the page they asked for. Only same-site paths are
// ever accepted, so ?next= can never become an open redirect.

/**
 * Accept only a same-site absolute path. Rejects full URLs,
 * protocol-relative //host, backslash tricks (/\host), and
 * control characters. Returns `fallback` for anything else.
 */
export function safeNext(raw: string | null | undefined, fallback: string): string {
  if (!raw) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return fallback;
  }
  if (/[\u0000-\u001f\u007f]/.test(raw)) return fallback;
  return raw;
}

/**
 * A final post-login destination: a safe path that is not itself
 * an auth screen. Sending a signed-in user back to /login or
 * /onboarding would loop (login sends signed-in users to
 * onboarding, onboarding sends finished users to ?next=).
 * Returns null when there is no usable destination.
 */
export function finalNext(raw: string | null | undefined): string | null {
  const next = safeNext(raw, "");
  if (!next) return null;
  const path = next.split(/[?#]/)[0];
  if (
    path === "/login" ||
    path === "/onboarding" ||
    path === "/totp-setup" ||
    path === "/totp-challenge"
  ) {
    return null;
  }
  return next;
}

/** /login link that returns to `nextPath` after sign-in. */
export function loginHref(nextPath: string): string {
  return `/login?next=${encodeURIComponent(nextPath)}`;
}

/**
 * Where login sends a freshly signed-in user: onboarding first
 * (it routes finished users onward), carrying the final
 * destination in its own ?next= when there is one.
 */
export function onboardingHref(rawNext: string | null | undefined): string {
  const next = finalNext(rawNext);
  return next ? `/onboarding?next=${encodeURIComponent(next)}` : "/onboarding";
}
