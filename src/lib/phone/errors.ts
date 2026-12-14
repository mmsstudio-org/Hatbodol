// HatBodol — phone OTP error type and HTTP response mapping.

export type PhoneOtpErrorCode =
  | "invalid_phone"
  | "taken"
  | "not_available"
  | "cooldown"
  | "hourly_limit"
  | "ip_limit"
  | "daily_limit"
  | "send_failed"
  | "invalid_code"
  | "expired_code";

export class PhoneOtpError extends Error {
  code: PhoneOtpErrorCode;
  retryAfterSeconds?: number;

  constructor(code: PhoneOtpErrorCode, retryAfterSeconds?: number) {
    super(code);
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/** Shared HTTP shape for OTP errors: clear Bangla + English
 *  message, 429s carry Retry-After. */
export function phoneOtpErrorResponse(error: PhoneOtpError): Response {
  const messages: Record<PhoneOtpErrorCode, [string, number]> = {
    invalid_phone: [
      "সঠিক ফোন নম্বর দিন, যেমন 01XXXXXXXXX। / Enter a valid phone number, like 01XXXXXXXXX.",
      400,
    ],
    taken: [
      "এই নম্বরটি অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে। / This number is already used by another account.",
      409,
    ],
    not_available: [
      "SMS দিয়ে ফোন যাচাই এখন চালু নেই। / Phone verification by SMS is not available right now.",
      503,
    ],
    cooldown: [
      "কিছুক্ষণ পরে আবার কোড পাঠান। / Please wait a little before requesting another code.",
      429,
    ],
    hourly_limit: [
      "এই নম্বরে এই ঘণ্টায় অনেকবার কোড পাঠানো হয়েছে। পরে আবার চেষ্টা করুন। / Too many codes sent to this number this hour. Please try again later.",
      429,
    ],
    ip_limit: [
      "এই সংযোগ থেকে অনেকবার কোড চাওয়া হয়েছে। পরে আবার চেষ্টা করুন। / Too many code requests from this connection. Please try again later.",
      429,
    ],
    daily_limit: [
      "আজকের কোড পাঠানোর সীমা শেষ। পরে আবার চেষ্টা করুন। / Today's code limit is finished. Please try again later.",
      429,
    ],
    send_failed: [
      "SMS পাঠানো যায়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন। / The SMS could not be sent. Please try again later.",
      503,
    ],
    invalid_code: [
      "কোডটি সঠিক নয়। SMS-এর ৬ সংখ্যার কোডটি আবার দেখুন। / The code is not correct. Check the 6-digit code in the SMS again.",
      400,
    ],
    expired_code: [
      "কোডটির মেয়াদ শেষ। নতুন কোড পাঠান। / The code has expired. Request a new code.",
      400,
    ],
  };
  const [message, status] = messages[error.code];
  return Response.json(
    {
      error: message,
      code: error.code,
      ...(error.retryAfterSeconds
        ? { retryAfterSeconds: error.retryAfterSeconds }
        : {}),
    },
    {
      status,
      ...(status === 429 && error.retryAfterSeconds
        ? { headers: { "Retry-After": String(error.retryAfterSeconds) } }
        : {}),
    },
  );
}
