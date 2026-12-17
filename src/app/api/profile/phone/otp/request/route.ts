// HatBadal — request a phone OTP.
// POST /api/profile/phone/otp/request { phone? } — signed-in user.
// Sends a 6-digit code by Relay SMS when SMS is configured. The
// number stays pending: nothing is saved on the account until the
// code confirms. Rate limits (per phone hourly/daily, per IP
// hourly, 60s cooldown) are checked before any SMS is sent.
// Friendly errors only; raw gateway messages never reach the client.

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import {
  PhoneOtpError,
  phoneOtpErrorResponse,
  requestPhoneOtp,
} from "@/lib/phone";
import { getClientIp, hashIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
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
      hashIp(getClientIp(request)),
    );
    return Response.json({ ok: true, ...result });
  } catch (e) {
    if (e instanceof PhoneOtpError) return phoneOtpErrorResponse(e);
    throw e;
  }
}
