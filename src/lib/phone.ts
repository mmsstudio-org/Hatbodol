// HatBodol — phone numbers.
// One phone binds to exactly one account (User.phone is @unique).
// Verification is an admin toggle (Site Setting
// phone_verification_required, default OFF). Toggle OFF: a saved phone
// just works, no OTP is offered, and posting is not blocked. Toggle
// ON with SMS configured: a new number is pending only, it is saved
// and verified together when the OTP confirms, so a wrong number is
// never stored. Toggle ON without SMS: the number saves unverified
// and an admin marks it verified (manual fallback). Misuse is reported as a Report
// with reason "phone_misuse" and targetUserId; an admin unbinds the
// number from Admin > Users ("Remove phone number").

// Split into modules under ./phone/; this file re-exports the
// public API so existing imports keep working.

export {
  getPhoneStatus,
  markPhoneVerified,
  maskPhone,
  normalizePhone,
  phonePostingBlocked,
  removeUserPhone,
  reportPhoneMisuse,
  setUserPhone,
  type PhoneStatus,
} from "./phone/core";
export {
  PhoneOtpError,
  phoneOtpErrorResponse,
  type PhoneOtpErrorCode,
} from "./phone/errors";
export { confirmPhoneOtp, requestPhoneOtp } from "./phone/otp";
