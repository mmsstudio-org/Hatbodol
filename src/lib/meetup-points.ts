// HatBodol — proposal meetup points (admin-configured list).
// The Super Admin edits a list of Bangla + English label pairs in
// Site Settings (BASIC segment, key proposal_meetup_points, one JSON
// string), the same dynamic-list pattern as the donation payment
// methods. BASIC is the right segment: these labels are public copy
// shown to every buyer, with no secret in them, like the donation
// instructions. The proposal modal receives only these labels from
// GET /api/meetup-points. Buyers can always write a custom place
// instead, so an empty configured list still works.
//
// This module is pure (no database import) so the settings editor
// and the smoke test can use it directly.

export interface MeetupPoint {
  bn: string;
  en: string;
}

export const MEETUP_POINTS_SETTING_KEY = "proposal_meetup_points";
export const MAX_MEETUP_POINTS = 12;
export const MAX_MEETUP_LABEL_LENGTH = 80;

/** Seeded defaults: the four points the modal used to hardcode, so
 *  behaviour is unchanged until the admin edits the list. */
export const DEFAULT_MEETUP_POINTS: MeetupPoint[] = [
  { bn: "কলেজ গেট", en: "College Gate" },
  { bn: "লাইব্রেরি", en: "Library" },
  { bn: "ক্যাম্পাস গেট", en: "Campus Gate" },
  { bn: "টাউন হল", en: "Town Hall" },
];

/**
 * Parse a stored JSON value (or an already-parsed value) into a
 * clean point list. Returns null when the value is unset or
 * malformed, so the caller can fall back to the defaults. A stored
 * empty list is a real admin choice and returns [], never the
 * defaults. Incomplete pairs are dropped and labels are trimmed.
 */
export function parseMeetupPoints(raw: unknown): MeetupPoint[] | null {
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    if (!raw.trim()) return null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed)) return null;
  const out: MeetupPoint[] = [];
  for (const item of parsed.slice(0, MAX_MEETUP_POINTS)) {
    if (!item || typeof item !== "object") continue;
    const m = item as Record<string, unknown>;
    const bn = typeof m.bn === "string" ? m.bn.trim() : "";
    const en = typeof m.en === "string" ? m.en.trim() : "";
    if (!bn || !en) continue;
    out.push({
      bn: bn.slice(0, MAX_MEETUP_LABEL_LENGTH),
      en: en.slice(0, MAX_MEETUP_LABEL_LENGTH),
    });
  }
  return out;
}

export function meetupPointsJson(points: MeetupPoint[]): string {
  return JSON.stringify(
    points.slice(0, MAX_MEETUP_POINTS).map((p) => ({
      bn: p.bn.trim(),
      en: p.en.trim(),
    })),
  );
}

/**
 * Validate a value about to be saved from Site Settings. Unlike
 * parsing for display, saving is strict: every row needs both
 * labels, each within the length cap, and the list within the count
 * cap, so a half-typed row is never silently dropped. An empty list
 * is valid. Returns a clear error message, or null when it saves.
 */
export function validateMeetupPoints(raw: unknown): string | null {
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return "Meetup points must be a list of Bangla and English labels";
    }
  }
  if (!Array.isArray(parsed)) {
    return "Meetup points must be a list of Bangla and English labels";
  }
  if (parsed.length > MAX_MEETUP_POINTS) {
    return `At most ${MAX_MEETUP_POINTS} meetup points`;
  }
  for (const [i, item] of parsed.entries()) {
    if (!item || typeof item !== "object") {
      return `Meetup point ${i + 1} needs a Bangla and an English label`;
    }
    const m = item as Record<string, unknown>;
    const bn = typeof m.bn === "string" ? m.bn.trim() : "";
    const en = typeof m.en === "string" ? m.en.trim() : "";
    if (!bn || !en) {
      return `Meetup point ${i + 1} needs a Bangla and an English label`;
    }
    if (
      bn.length > MAX_MEETUP_LABEL_LENGTH ||
      en.length > MAX_MEETUP_LABEL_LENGTH
    ) {
      return `Meetup point ${i + 1} label is too long (max ${MAX_MEETUP_LABEL_LENGTH} characters)`;
    }
  }
  return null;
}
