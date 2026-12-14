// HatBodol — donation payment methods (dynamic list), server side.
// The admin edits a list of { label, number, name? } entries (bKash,
// Nagad, Rocket, anything) in Site Settings > Donations, stored as
// one TECHNICAL setting (donation_payment_methods, a JSON string).
// The support page shows only entries that have a number.
// Parsing/serialising lives in donation-methods-shared.ts so the
// admin editor stays client-safe.

import { getSetting } from "./site-settings";
import {
  DEFAULT_DONATION_METHODS,
  parseDonationMethods,
  type DonationMethod,
} from "./donation-methods-shared";

export {
  DEFAULT_DONATION_METHODS,
  donationMethodsJson,
  parseDonationMethods,
  type DonationMethod,
} from "./donation-methods-shared";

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
