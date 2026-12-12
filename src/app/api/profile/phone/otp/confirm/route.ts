// HatBodol — confirm a phone OTP.
// POST /api/profile/phone/otp/confirm { phone, code } — signed-in
// user. On success the number is bound to the account and marked
// verified. Friendly errors only.

import { auth } from "@/auth";
import { PhoneOtpError, confirmPhoneOtp } from "@/lib/phone";

function otpError(error: PhoneOtpError) {
  const messages = {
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
  } as const;
  const [message, status] = messages[error.code];
  return Response.json({ error: message, code: error.code }, { status });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: { phone?: unknown; code?: unknown };
  try {
    body = (await request.json()) as { phone?: unknown; code?: unknown };
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body.phone !== "string" || typeof body.code !== "string") {
    return Response.json(
      { error: "phone and code required" },
      { status: 400 },
    );
  }
  try {
    return Response.json(
      await confirmPhoneOtp(session.user.id, body.phone, body.code),
    );
  } catch (e) {
    if (e instanceof PhoneOtpError) return otpError(e);
    throw e;
  }
}
