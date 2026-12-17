// HatBadal — server startup checks (SEC-24).
// Runs once when a server instance starts. Warns early and clearly
// about environment that would otherwise fail later with a confusing
// 500: a missing/odd ENCRYPTION_KEY breaks TOTP and every encrypted
// Site Settings secret; a missing NEXTAUTH_SECRET or DATABASE_URL
// breaks sign-in. Nothing throws, so a transient misconfig never
// takes the whole server down; the messages are actionable.

export function register() {
  if (process.env.NODE_ENV !== "production") return;
  const problems: string[] = [];

  const enc = process.env.ENCRYPTION_KEY ?? "";
  if (!/^[0-9a-fA-F]{64}$/.test(enc)) {
    problems.push(
      "ENCRYPTION_KEY is missing or not 64 hex characters (openssl rand -hex 32). TOTP setup and encrypted Site Settings secrets will fail.",
    );
  }
  if (!process.env.NEXTAUTH_SECRET) {
    problems.push("NEXTAUTH_SECRET is not set. Sign-in will fail.");
  }
  if (!process.env.DATABASE_URL) {
    problems.push("DATABASE_URL is not set. Every database query will fail.");
  }
  if (!process.env.CRON_SECRET) {
    problems.push(
      "CRON_SECRET is not set. /api/cron/* will reject every scheduled run.",
    );
  }

  if (problems.length > 0) {
    console.error(
      `[hat-bodol] Environment check found ${problems.length} problem(s):`,
    );
    for (const p of problems) console.error(`  - ${p}`);
  }
}
