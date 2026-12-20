// HatBadal — listing card time label, deliberately vague buckets
// instead of an exact age, so an older listing does not look stale
// at a glance: today, this week, this month, then nothing at all.
// One shared helper for every item card; to go back to exact ages,
// swap the card mapping back to relativeTime in @/lib/shop, which
// stays available for notifications, proposals and detail pages.

export function listingTimeLabel(
  iso: string,
  lang: "bn" | "en",
  now: number = Date.now(),
): string | null {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return null;
  const days = Math.floor(Math.max(0, now - then) / 86_400_000);
  if (days < 1) return lang === "bn" ? "আজ" : "Today";
  if (days < 7) return lang === "bn" ? "এই সপ্তাহে" : "This week";
  if (days < 30) return lang === "bn" ? "এই মাসে" : "This month";
  return null;
}
