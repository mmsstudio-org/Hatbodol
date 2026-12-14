// HatBodol — TOTP / 2FA (Batch 2 Step 2).
// TOTP via `otpauth`, QR codes via `qrcode` (data URLs only, no files).
// The base32 secret is stored ENCRYPTED in User.totpSecret with
// ENCRYPTION_KEY (see src/lib/encryption.ts); it is never sent to
// the client and never written to the audit log.
// The sensitive-action window lives in TwoFactorCheck: one row per
// user, verifiedAt updated on every successful TOTP check (login
// challenge counts too). A check is valid for 15 minutes.
//
// NOTE on the generated Prisma client: `prisma generate` cannot run
// in this VM yet, so the local generated client does not know the
// new User fields / TwoFactorCheck model. The typed wrappers below
// cast the calls (same pattern as src/lib/shop.ts); on the Mac /
// Vercel, after `npx prisma db push`, the generated client has them
// for real and the casts stay harmless.

import { Prisma } from "@prisma/client";
import { Secret, TOTP } from "otpauth";
import db from "@/lib/db";
import { decryptSecret, encryptSecret } from "@/lib/encryption";

/** How long a successful TOTP check stays valid (sensitive actions). */
export const TOTP_WINDOW_MS = 15 * 60 * 1000;

const ISSUER = "HatBodol";

/** New random base32 secret (160 bits, the usual authenticator size). */
export function generateTotpSecret(): string {
  return new Secret({ size: 20 }).base32;
}

/** otpauth:// URL for the authenticator app (label is the user email). */
export function totpAuthUrl(secret: string, email: string): string {
  const totp = new TOTP({
    issuer: ISSUER,
    label: email || "HatBodol",
    secret: Secret.fromBase32(secret),
  });
  return totp.toString();
}

/** Check a 6-digit code against the secret. Accepts one step of
 *  clock drift either way (window 1 = previous, current, next). */
export function verifyTotpCode(secret: string, code: string): boolean {
  const clean = code.replace(/\D/g, "");
  if (clean.length !== 6) return false;
  try {
    const totp = new TOTP({
      issuer: ISSUER,
      label: "HatBodol",
      secret: Secret.fromBase32(secret),
    });
    return totp.validate({ token: clean, window: 1 }) !== null;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Database access (cast wrappers, see the note at the top of the file)
// ---------------------------------------------------------------------------

export interface TotpUserRow {
  id: string;
  email: string | null;
  role: string;
  totpSecret: string | null;
  totpEnabled: boolean;
  totpVerifiedAt: Date | null;
}

interface TwoFactorCheckRow {
  userId: string;
  verifiedAt: Date;
}

type UnknownFn = (args: unknown) => Promise<unknown>;

/** Load the TOTP fields of one user (null when the user is gone). */
export async function getTotpUser(
  userId: string,
): Promise<TotpUserRow | null> {
  const findUnique = db.user.findUnique as unknown as UnknownFn;
  const row = (await findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      totpSecret: true,
      totpEnabled: true,
      totpVerifiedAt: true,
    },
  })) as TotpUserRow | null;
  return row;
}

/** Decrypt the stored secret (null when none is stored yet). */
export function decryptTotpSecret(user: TotpUserRow): string | null {
  if (!user.totpSecret) return null;
  try {
    return decryptSecret(user.totpSecret);
  } catch {
    return null;
  }
}

/** Store a fresh (still unverified) secret and switch TOTP off until
 *  the first code is verified. Returns the plain secret for the
 *  setup response; the plain secret is never stored. */
export async function storeTotpSecret(
  userId: string,
  secret: string,
): Promise<void> {
  const update = db.user.update as unknown as UnknownFn;
  await update({
    where: { id: userId },
    data: { totpSecret: encryptSecret(secret), totpEnabled: false },
  });
}

/** Mark TOTP enabled after the first verified code. */
export async function enableTotp(userId: string): Promise<void> {
  const update = db.user.update as unknown as UnknownFn;
  await update({
    where: { id: userId },
    data: { totpEnabled: true, totpVerifiedAt: new Date() },
  });
}

function twoFactorCheckDelegate(): {
  upsert: UnknownFn;
  findUnique: UnknownFn;
} {
  const client = db as unknown as {
    twoFactorCheck: { upsert: UnknownFn; findUnique: UnknownFn };
  };
  return client.twoFactorCheck;
}

/** Record a successful TOTP check: upsert the window row and stamp
 *  the user. Login challenges count too. */
export async function markTotpVerified(userId: string): Promise<void> {
  const now = new Date();
  const { upsert } = twoFactorCheckDelegate();
  await upsert({
    where: { userId },
    update: { verifiedAt: now },
    create: { userId, verifiedAt: now },
  });
  const update = db.user.update as unknown as UnknownFn;
  await update({
    where: { id: userId },
    data: { totpVerifiedAt: now },
  });
}

/** Is the user's last successful TOTP check still inside 15 minutes? */
export async function isTotpWindowValid(userId: string): Promise<boolean> {
  const { findUnique } = twoFactorCheckDelegate();
  const row = (await findUnique({
    where: { userId },
    select: { verifiedAt: true },
  })) as TwoFactorCheckRow | null;
  if (!row) return false;
  return Date.now() - new Date(row.verifiedAt).getTime() < TOTP_WINDOW_MS;
}

/** For API routes (Step 3 sensitive actions): { ok: true } when the
 *  15-minute window is open, otherwise { ok: false, needTwoFactor: true }.
 *  The client shows the TOTP modal on needTwoFactor and retries. */
export async function requireTotpWindow(
  userId: string,
): Promise<{ ok: true } | { ok: false; needTwoFactor: true }> {
  if (await isTotpWindowValid(userId)) return { ok: true };
  return { ok: false, needTwoFactor: true };
}

/** Write a TOTP audit event (totp.enable / totp.verify / ...). */
export async function auditTotp(
  actorId: string,
  action: string,
  details?: Record<string, unknown>,
): Promise<void> {
  await db.auditLog.create({
    data: {
      actorId,
      action,
      entityType: "User",
      entityId: actorId,
      details: (details ?? {}) as Prisma.InputJsonValue,
    },
  });
}
