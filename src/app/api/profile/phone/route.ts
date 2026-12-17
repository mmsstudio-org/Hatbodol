// HatBadal — own phone number.
// GET /api/profile/phone — current phone + verification status.
// POST /api/profile/phone { phone } — save own phone without OTP.
// 400 for a bad number, 409 when the number already belongs to
// another account, 403 when verification is required and SMS works
// (the number must be verified through the pending OTP flow first,
// so a wrong number is never saved).

import { guardJsonMutation } from "@/lib/request-guard";
import { auth } from "@/auth";
import { getPhoneStatus, setUserPhone } from "@/lib/phone";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return Response.json(await getPhoneStatus(session.user.id));
}

export async function POST(request: Request) {
  const __guard = guardJsonMutation(request);
  if (__guard) return __guard;
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let body: { phone?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body.phone !== "string") {
    return Response.json({ error: "phone required" }, { status: 400 });
  }
  try {
    return Response.json(await setUserPhone(session.user.id, body.phone));
  } catch (e) {
    const msg = (e as Error).message;
    if (msg === "invalid") {
      return Response.json(
        { error: "invalid phone number" },
        { status: 400 },
      );
    }
    if (msg === "verification_required") {
      return Response.json(
        {
          error:
            "কোড দিয়ে যাচাই করে নম্বরটি সংরক্ষণ করুন / Verify the number with the SMS code to save it",
          code: "verification_required",
        },
        { status: 403 },
      );
    }
    if (msg === "taken") {
      return Response.json(
        { error: "phone already in use" },
        { status: 409 },
      );
    }
    throw e;
  }
}
