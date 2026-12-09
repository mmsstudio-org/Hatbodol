// HatBodol — donation payment methods (dynamic list).
// The admin edits a list of { label, number, name? } entries (bKash,
// Nagad, Rocket, anything) in Site Settings > Donations, stored as
// one TECHNICAL setting (donation_payment_methods, a JSON string).
// The support page shows only entries that have a number.
// Legacy: the old fixed bkash_number / nagad_number keys are migrated
// into the list ONCE, then cleared so they can never come back.

import { getSetting, setSettingValue } from "./site-settings";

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

/** The effective method list: the stored list when it has entries,
 *  otherwise a one-time migration from the old fixed bKash / Nagad
 *  keys (then those keys are cleared, so the migration never runs
 *  again), otherwise the seeded defaults with empty numbers. */
export async function getDonationMethods(): Promise<DonationMethod[]> {
  const raw = await getSetting<string>(
    "TECHNICAL",
    "donation_payment_methods",
    "",
  );
  const stored = parseDonationMethods(raw);
  if (stored.length > 0) return stored;

  const [bkashNumber, bkashName, nagadNumber, nagadName] =
    await Promise.all([
      getSetting<string>("TECHNICAL", "bkash_number", ""),
      getSetting<string>("TECHNICAL", "bkash_account_name", ""),
      getSetting<string>("TECHNICAL", "nagad_number", ""),
      getSetting<string>("TECHNICAL", "nagad_account_name", ""),
    ]);
  const migrated: DonationMethod[] = [];
  if (bkashNumber.trim()) {
    migrated.push({
      label: "bKash",
      number: bkashNumber.trim(),
      ...(bkashName.trim() ? { name: bkashName.trim() } : {}),
    });
  }
  if (nagadNumber.trim()) {
    migrated.push({
      label: "Nagad",
      number: nagadNumber.trim(),
      ...(nagadName.trim() ? { name: nagadName.trim() } : {}),
    });
  }
  if (migrated.length > 0) {
    const json = donationMethodsJson(migrated);
    await setSettingValue("TECHNICAL", "donation_payment_methods", json, null, false).catch(
      () => undefined,
    );
    // Clear the legacy keys so a later "delete all methods" in the
    // admin panel cannot resurrect them.
    await Promise.all([
      setSettingValue("TECHNICAL", "bkash_number", "", null, false),
      setSettingValue("TECHNICAL", "bkash_account_name", "", null, false),
      setSettingValue("TECHNICAL", "nagad_number", "", null, false),
      setSettingValue("TECHNICAL", "nagad_account_name", "", null, false),
    ]).catch(() => undefined);
    return migrated;
  }
  return DEFAULT_DONATION_METHODS;
}
