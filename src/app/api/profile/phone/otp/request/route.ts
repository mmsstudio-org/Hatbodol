// HatBodol — request a phone OTP.
// POST /api/profile/phone/otp/request { phone? } — signed-in user.
// Sends a 6-digit code by Relay SMS when SMS is configured. The
// number stays pending: nothing is saved on the account until the
// code confirms. Friendly errors only; raw
// gateway messages never reach the client.

import { auth } from "@/auth";
import { PhoneOtpError, requestPhoneOtp } from "@/lib/phone";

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
    invalid_code: ["কোডটি সঠিক নয়। / The code is not correct.", 400],
    expired_code: [
      "কোডটির মেয়াদ শেষ। নতুন কোড পাঠান। / The code has expired. Request a new code.",
      400,
    ],
  } as const;
  const [message, status] = messages[error.code];
  return Response.json(
    {
      error: message,
      code: error.code,
      ...(error.retryAfterSeconds
        ? { retryAfterSeconds: error.retryAfterSeconds }
        : {}),
    },
    { status },
  );
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: { phone?: unknown } = {};
  try {
    body = (await request.json()) as { phone?: unknown };
  } catch {
    body = {};
  }
  try {
    const result = await requestPhoneOtp(
      session.user.id,
      typeof body.phone === "string" ? body.phone : undefined,
    );
    return Response.json({ ok: true, ...result });
  } catch (e) {
    if (e instanceof PhoneOtpError) return otpError(e);
    throw e;
  }
}
