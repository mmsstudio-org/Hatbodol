// HatBodol — donation payment methods (dynamic list).
// The admin edits a list of { label, number, name? } entries (bKash,
// Nagad, Rocket, anything) in Site Settings > Donations, stored as
// one TECHNICAL setting (donation_payment_methods, a JSON string).
// The support page shows only entries that have a number.

import { getSetting } from "./site-settings";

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
    methods.slice(0, MAX_METHODS).map((m) => ({
      label: m.label.trim(),
      number: m.number.trim(),
      ...(m.name?.trim() ? { name: m.name.trim() } : {}),
    })),
  );
}

/** The effective method list: the stored list when it has
 *  entries, otherwise the seeded defaults with empty numbers. */
export async function getDonationMethods(): Promise<DonationMethod[]> {
  const raw = await getSetting<string>(
    "TECHNICAL",
    "donation_payment_methods",
    "",
  );
  const stored = parseDonationMethods(raw);
  return stored.length > 0 ? stored : DEFAULT_DONATION_METHODS;
}
