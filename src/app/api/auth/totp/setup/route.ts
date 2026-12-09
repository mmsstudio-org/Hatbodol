// HatBodol — TOTP setup.
// POST /api/auth/totp/setup — signed-in user only.
// Generates a fresh base32 secret, stores it ENCRYPTED (TOTP stays
// OFF until the first code is verified), and returns the otpauth URL,
// a QR data URL and the manual secret for the setup screen. The
// plain secret is shown here once and never stored or logged.

import QRCode from "qrcode";
import { auth } from "@/auth";
import {
  generateTotpSecret,
  getTotpUser,
  storeTotpSecret,
  totpAuthUrl,
} from "@/lib/totp";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = await getTotpUser(session.user.id);
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }
  const secret = generateTotpSecret();
  try {
    await storeTotpSecret(user.id, secret);
  } catch (err) {
    // A missing or malformed ENCRYPTION_KEY is a server setup problem,
    // not a user error: return a clean JSON error so the setup screen
    // can tell the admin exactly what to fix instead of a bare 500.
    if (err instanceof Error && err.message.includes("ENCRYPTION_KEY")) {
      return Response.json(
        { error: "encryption_key" },
        { status: 500 },
      );
    }
    throw err;
  }
  const url = totpAuthUrl(secret, user.email ?? "HatBodol");
  const qrDataUrl = await QRCode.toDataURL(url, {
    margin: 1,
    width: 240,
    errorCorrectionLevel: "M",
  });
  return Response.json({ otpauthUrl: url, qrDataUrl, secret });
}
