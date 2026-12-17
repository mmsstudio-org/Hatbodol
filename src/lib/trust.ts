// HatBadal — trusted seller rule (shared, pure).
//
// A seller is trusted only with real history:
//   - at least the admin-set confirmed-deals threshold
//     (LimitConfig promotion rule, default 2), AND
//   - a verified phone number, AND
//   - an account at least 7 days old, AND
//   - not suspended.
// Phone verification alone never makes a new seller trusted.
// The server computes this; clients only render the result.

export const DEFAULT_TRUSTED_DEALS = 2;
export const TRUSTED_MIN_ACCOUNT_DAYS = 7;

export interface TrustFields {
  confirmedDeals?: number | null;
  phoneVerifiedAt?: Date | string | null;
  phoneVerified?: boolean;
  createdAt?: Date | string | null;
  suspended?: boolean | null;
}

export function isTrustedSeller(
  user: TrustFields,
  trustedDeals: number = DEFAULT_TRUSTED_DEALS,
): boolean {
  if (user.suspended) return false;
  const deals = user.confirmedDeals ?? 0;
  if (deals < Math.max(1, trustedDeals)) return false;
  const phoneOk = user.phoneVerified ?? Boolean(user.phoneVerifiedAt);
  if (!phoneOk) return false;
  if (user.createdAt) {
    const ageMs = Date.now() - new Date(user.createdAt).getTime();
    if (ageMs < TRUSTED_MIN_ACCOUNT_DAYS * 24 * 60 * 60 * 1000) return false;
  }
  return true;
}

export const TRUST_RULE_BN =
  "বিশ্বস্ত বিক্রেতা মানে: অন্তত ২টি নিশ্চিত লেনদেন, যাচাই করা ফোন নম্বর এবং অন্তত ৭ দিনের পুরনো অ্যাকাউন্ট।";
export const TRUST_RULE_EN =
  "Trusted seller means at least 2 confirmed deals, a verified phone number, and an account at least 7 days old.";
