// HatBodol — donation payment methods, client-safe parts.
// Split from src/lib/donation-methods.ts so the admin editor can
// import parsing/serialising without pulling server-only code
// (site settings, database, next/cache) into the client bundle.


export interface DonationMethod {
  label: string;
  number: string;
  name?: string;
}

/** Seeded defaults: the two methods everyone knows, numbers empty
 *  until the admin fills them in. */
export const DEFAULT_DONATION_METHODS: DonationMethod[] = [
  { label: "bKash", number: "" },
  { label: "Nagad", number: "" },
];

const MAX_METHODS = 10;

/** Parse a stored JSON value (or an already-parsed value) into a
 *  clean method list. Anything malformed returns []. */
export function parseDonationMethods(raw: unknown): DonationMethod[] {
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) return [];
  const out: DonationMethod[] = [];
  for (const item of parsed.slice(0, MAX_METHODS)) {
    if (!item || typeof item !== "object") continue;
    const m = item as Record<string, unknown>;
    const label = typeof m.label === "string" ? m.label.trim() : "";
    const number = typeof m.number === "string" ? m.number.trim() : "";
    const name = typeof m.name === "string" ? m.name.trim() : "";
    if (!label) continue;
    out.push({ label, number, ...(name ? { name } : {}) });
  }
  return out;
}

export function donationMethodsJson(methods: DonationMethod[]): string {
  return JSON.stringify(
    methods
      .slice(0, MAX_METHODS)
      // A brand-new row the admin added but has not filled in yet
      // is editor-only state: it must not dirty the settings form
      // or reach the saved value. Trimming also happens here, on
      // save, so trailing spaces survive while typing.
      .filter((m) => m.label.trim() || m.number.trim() || m.name?.trim())
      .map((m) => ({
        label: m.label.trim(),
        number: m.number.trim(),
        ...(m.name?.trim() ? { name: m.name.trim() } : {}),
      })),
  );
}

