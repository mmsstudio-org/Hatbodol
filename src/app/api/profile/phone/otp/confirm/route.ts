// HatBodol — confirm a phone OTP.
// POST /api/profile/phone/otp/confirm { phone, code } — signed-in
// user. On success the number is bound to the account and marked
// verified. Friendly errors only.

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import {
  PhoneOtpError,
  confirmPhoneOtp,
  phoneOtpErrorResponse,
} from "@/lib/phone";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const limited = await enforceRateLimit({
    bucket: "auth_check",
    request,
    userId: session.user.id,
    userLimitKey: "rate_limit_auth_user_per_hour",
    ipLimitKey: "rate_limit_auth_ip_per_hour",
    failClosed: true,
  });
  if (limited) return limited;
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
    if (e instanceof PhoneOtpError) return phoneOtpErrorResponse(e);
    throw e;
  }
}
