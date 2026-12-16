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
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { Secret, TOTP } from "otpauth";
import db from "@/lib/db";
import { decryptSecret, encryptSecret } from "@/lib/encryption";
import { getTotpWindowMinutes } from "@/lib/site-settings";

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

/** Is the user's last successful TOTP check still inside the
 *  admin-configured window (default 15 minutes)? */
export async function isTotpWindowValid(userId: string): Promise<boolean> {
  const { findUnique } = twoFactorCheckDelegate();
  const row = (await findUnique({
    where: { userId },
    select: { verifiedAt: true },
  })) as TwoFactorCheckRow | null;
  if (!row) return false;
  const minutes = await getTotpWindowMinutes();
  return Date.now() - new Date(row.verifiedAt).getTime() < minutes * 60 * 1000;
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

// ---------------------------------------------------------------------------
// Backup / recovery codes (SEC-27).
// 10 one-time codes. Verification uses a salted scrypt hash; an
// AES-encrypted copy (ENCRYPTION_KEY) lets the owner view the codes
// again after a fresh TOTP check. A used code is stamped and
// cannot be reused. Backup codes
// work anywhere a TOTP code does (login challenge and sensitive
// actions), so a lost device does not lock the account out.
// ---------------------------------------------------------------------------

/** Unambiguous alphabet (no I, O, 0, 1) for readable codes. */
const BACKUP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const BACKUP_CODE_COUNT = 10;

/** Normalise a typed code: uppercase, strip spaces and dashes. */
export function normalizeBackupCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function hashBackupCode(code: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(normalizeBackupCode(code), salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function verifyBackupHash(code: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(normalizeBackupCode(code), salt, 32);
  const expected = Buffer.from(hash, "hex");
  return (
    candidate.length === expected.length && timingSafeEqual(candidate, expected)
  );
}

function randomBackupCode(): string {
  const bytes = randomBytes(8);
  let out = "";
  for (let i = 0; i < 8; i += 1) {
    out += BACKUP_ALPHABET[bytes[i] % BACKUP_ALPHABET.length];
  }
  return `${out.slice(0, 4)}-${out.slice(4)}`;
}

interface BackupCodeDelegate {
  deleteMany: UnknownFn;
  create: UnknownFn;
  findMany: UnknownFn;
  update: UnknownFn;
  count: UnknownFn;
}

function backupCodeDelegate(): BackupCodeDelegate {
  return (db as unknown as { totpBackupCode: BackupCodeDelegate })
    .totpBackupCode;
}

/** Replace all backup codes for a user and return the plain codes
 *  (shown once). Called right after setup and by "regenerate". */
export async function regenerateBackupCodes(
  userId: string,
): Promise<string[]> {
  const delegate = backupCodeDelegate();
  await delegate.deleteMany({ where: { userId } });
  const plain: string[] = [];
  for (let i = 0; i < BACKUP_CODE_COUNT; i += 1) {
    const code = randomBackupCode();
    plain.push(code);
    await delegate.create({
      data: { userId, codeHash: hashBackupCode(code), codeCipher: encryptSecret(code) },
    });
  }
  return plain;
}

/** Try a backup code. On a match the code is spent and true is
 *  returned. False for anything else (wrong, used, unknown). */
export async function verifyBackupCode(
  userId: string,
  code: string,
): Promise<boolean> {
  const clean = normalizeBackupCode(code);
  if (clean.length < 6) return false;
  const delegate = backupCodeDelegate();
  const rows = (await delegate.findMany({
    where: { userId, usedAt: null },
    select: { id: true, codeHash: true },
  })) as { id: string; codeHash: string }[];
  for (const row of rows) {
    if (verifyBackupHash(clean, row.codeHash)) {
      await delegate.update({
        where: { id: row.id },
        data: { usedAt: new Date() },
      });
      return true;
    }
  }
  return false;
}

export interface BackupCodeView {
  /** Plain code, or null for legacy hashed-only rows. */
  code: string | null;
  used: boolean;
}

/** All backup codes for viewing. Caller MUST have verified a fresh
 *  TOTP window first; this returns plain codes. Legacy rows without
 *  an encrypted copy come back with code: null (view unavailable
 *  until the user rotates). */
export async function listBackupCodes(
  userId: string,
): Promise<BackupCodeView[]> {
  const delegate = backupCodeDelegate();
  const rows = (await delegate.findMany({
    where: { userId },
    select: { codeCipher: true, usedAt: true },
    orderBy: { createdAt: "asc" },
  })) as { codeCipher: string | null; usedAt: Date | null }[];
  return rows.map((row) => {
    let code: string | null = null;
    if (row.codeCipher) {
      try {
        code = decryptSecret(row.codeCipher);
      } catch {
        code = null;
      }
    }
    return { code, used: Boolean(row.usedAt) };
  });
}

/** How many backup codes exist in total (used + unused). */
export async function countBackupCodes(userId: string): Promise<number> {
  const delegate = backupCodeDelegate();
  return (await delegate.count({ where: { userId } })) as number;
}

/** How many unused backup codes remain (0 = the user should regenerate). */
export async function countUnusedBackupCodes(userId: string): Promise<number> {
  const delegate = backupCodeDelegate();
  return (await delegate.count({ where: { userId, usedAt: null } })) as number;
}

/** Turn TOTP off completely: clear the secret, the enabled flag, the
 *  verification window, and every backup code. Callers must have
 *  verified a fresh TOTP (or backup) code and must not be an admin. */
export async function disableTotp(userId: string): Promise<void> {
  const update = db.user.update as unknown as UnknownFn;
  await update({
    where: { id: userId },
    data: {
      totpEnabled: false,
      totpSecret: null,
      totpVerifiedAt: null,
    },
  });
  await backupCodeDelegate().deleteMany({ where: { userId } });
  const del = (db as unknown as {
    twoFactorCheck: { deleteMany: UnknownFn };
  }).twoFactorCheck;
  await del.deleteMany({ where: { userId } });
}

/** Admins and Super Admins must keep TOTP on (mandatory step-up). */
export function isAdminRole(role: unknown): boolean {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}

// ---------------------------------------------------------------------------
// Login 2FA (14 Dec 2026). An enrolled user must pass a TOTP or
// backup-code challenge once per login session before using the
// site. The stamp lives on the Session row, so a new Google login
// (a new session) asks again and a verified session never does.
// ---------------------------------------------------------------------------

/** Auth.js database-session cookie names (secure + plain). */
const SESSION_COOKIE_NAMES = [
  "__Secure-authjs.session-token",
  "authjs.session-token",
  "__Secure-next-auth.session-token",
  "next-auth.session-token",
];

/** Pull the Auth.js session token out of a Cookie header. */
export function sessionTokenFromCookieHeader(
  header: string | null | undefined,
): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const name = part.slice(0, eq).trim();
    if (SESSION_COOKIE_NAMES.includes(name)) {
      const value = part.slice(eq + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}

interface SessionDelegate {
  findUnique: UnknownFn;
  updateMany: UnknownFn;
}

function sessionDelegate(): SessionDelegate {
  return (db as unknown as { session: SessionDelegate }).session;
}

export interface LoginTotpState {
  /** TOTP is enrolled, so this login must be challenged. */
  enrolled: boolean;
  /** This session already passed the challenge. */
  sessionVerified: boolean;
  /** Enrolled and not yet verified in this session. */
  needsLoginChallenge: boolean;
}

/** Login-challenge state for one user + session token. A missing
 *  or unknown token counts as unverified for enrolled users. */
export async function getLoginTotpState(
  userId: string,
  sessionToken: string | null,
): Promise<LoginTotpState> {
  const user = await getTotpUser(userId);
  const enrolled = Boolean(user?.totpEnabled);
  if (!enrolled) {
    return { enrolled, sessionVerified: true, needsLoginChallenge: false };
  }
  let sessionVerified = false;
  if (sessionToken) {
    const row = (await sessionDelegate().findUnique({
      where: { sessionToken },
      select: { userId: true, totpVerifiedAt: true, expires: true },
    })) as {
      userId: string;
      totpVerifiedAt: Date | null;
      expires: Date;
    } | null;
    sessionVerified = Boolean(
      row &&
        row.userId === userId &&
        row.totpVerifiedAt &&
        new Date(row.expires).getTime() > Date.now(),
    );
  }
  return {
    enrolled,
    sessionVerified,
    needsLoginChallenge: !sessionVerified,
  };
}

/** Stamp this login session as 2FA-verified. */
export async function markSessionTotpVerified(
  userId: string,
  sessionToken: string | null,
): Promise<void> {
  if (!sessionToken) return;
  await sessionDelegate().updateMany({
    where: { sessionToken, userId },
    data: { totpVerifiedAt: new Date() },
  });
}
