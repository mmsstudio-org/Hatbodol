// HatBodol — buyer sold-mark delay helpers (shared client + server).
// After the seller accepts/reserves a proposal, the buyer must wait
// an admin-set number of hours before marking the deal sold. The
// seller has no such lock. The server enforces this; the UI only
// mirrors it so the button can show the remaining time.

/** When the buyer may mark sold, from the accept/reserve moment. */
export function buyerSoldUnlockAt(
  reservedAtIso: string | null | undefined,
  delayHours: number,
): Date | null {
  if (!reservedAtIso) return null;
  const start = new Date(reservedAtIso).getTime();
  if (Number.isNaN(start)) return null;
  return new Date(start + Math.max(0, delayHours) * 60 * 60 * 1000);
}

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
function digits(n: number, lang: "bn" | "en"): string {
  const s = String(n);
  return lang === "bn" ? s.replace(/\d/g, (d) => BN_DIGITS[+d]) : s;
}

/** "১ ঘণ্টা ২৫ মিনিট" / "1h 25m" for the disabled sold button. */
export function formatSoldWait(ms: number, lang: "bn" | "en"): string {
  const totalMins = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (lang === "bn") {
    if (h > 0 && m > 0)
      return `${digits(h, lang)} ঘণ্টা ${digits(m, lang)} মিনিট`;
    if (h > 0) return `${digits(h, lang)} ঘণ্টা`;
    return `${digits(m, lang)} মিনিট`;
  }
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}
