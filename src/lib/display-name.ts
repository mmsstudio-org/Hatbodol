// HatBadal — display name rules (shared client + server).
// A user may edit their display name when the Google name is
// slightly off. The edited name wins everywhere and Google
// sign-in never overwrites it. Clearing it returns to the
// Google name.

export interface NameFields {
  displayName?: string | null;
  firstName?: string | null;
  name?: string | null;
}

/** The name to show: edited name first, then Google name. */
export function effectiveDisplayName(user: NameFields): string | null {
  return (
    user.displayName?.trim() ||
    user.firstName?.trim() ||
    user.name?.trim() ||
    null
  );
}

/** Full effective name (not just first name) for profile headers. */
export function effectiveFullName(user: NameFields): string | null {
  return user.displayName?.trim() || user.name?.trim() || user.firstName?.trim() || null;
}

export function firstTokenOf(name: string | null | undefined): string | null {
  const t = name?.trim().split(/\s+/)[0];
  return t || null;
}

export type DisplayNameError = "too_short" | "too_long" | "url" | "phone";

/** Validate an edited display name. Returns the cleaned name or
 *  an error code. 2..60 characters, no URLs, no phone-like text. */
export function validateDisplayName(
  raw: string,
): { ok: true; name: string } | { ok: false; error: DisplayNameError } {
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < 2) return { ok: false, error: "too_short" };
  if (name.length > 60) return { ok: false, error: "too_long" };
  if (/https?:\/\/|www\.|\.(com|net|org|bd|io|me|xyz)\b/i.test(name)) {
    return { ok: false, error: "url" };
  }
  const digits = name.replace(/\D/g, "");
  if (digits.length >= 7 && /^[\d\s+\-()]+$/.test(name)) {
    return { ok: false, error: "phone" };
  }
  if (/01[3-9]\d{8}/.test(name.replace(/[\s\-()]/g, ""))) {
    return { ok: false, error: "phone" };
  }
  return { ok: true, name };
}

export const DISPLAY_NAME_ERRORS: Record<DisplayNameError, [string, string]> = {
  too_short: [
    "নাম অন্তত ২ অক্ষরের হতে হবে।",
    "Name must be at least 2 characters.",
  ],
  too_long: [
    "নাম সর্বোচ্চ ৬০ অক্ষরের হতে পারে।",
    "Name can be at most 60 characters.",
  ],
  url: ["নামে লিংক দেওয়া যাবে না।", "Name cannot contain a link."],
  phone: [
    "নামে ফোন নম্বর দেওয়া যাবে না।",
    "Name cannot contain a phone number.",
  ],
};

/** Next allowed change moment, or null when change is allowed now. */
export function nextAllowedChangeAt(
  changedAt: Date | string | null | undefined,
  cooldownDays: number,
): Date | null {
  if (!changedAt || cooldownDays <= 0) return null;
  const at = new Date(changedAt).getTime();
  if (Number.isNaN(at)) return null;
  const next = new Date(at + cooldownDays * 24 * 60 * 60 * 1000);
  return next.getTime() > Date.now() ? next : null;
}
