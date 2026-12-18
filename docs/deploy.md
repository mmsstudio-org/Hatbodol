# HatBadal Deploy — Vercel

HatBadal deploys on Vercel from the `main` branch. Work happens on
the `muse` branch; the user reviews, merges `muse` into `main`, and
Vercel auto-deploys. Nothing in this doc deploys anything by itself.

## Environment variables (Vercel only)

`.env` holds **only** these values. Everything else (SMTP,
Telegram, storage, bKash, site copy, colours, logo) comes from Site
Settings in the database — never add them as env vars.

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | Neon Postgres pooled connection URL |
| `DIRECT_URL` | Neon Postgres direct connection URL (no pooler) |
| `NEXTAUTH_URL` | The production URL, e.g. `https://hatbadal.com` (pins and trusts that origin for Auth.js) |
| `AUTH_TRUST_HOST` | Optional. Only for self-hosting in production without `NEXTAUTH_URL`/`AUTH_URL`, behind a proxy that sanitises `Host`. Not needed on Vercel. See Host trust below |
| `NEXTAUTH_SECRET` | Random secret for NextAuth sessions |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `SUPER_ADMIN_EMAIL` | Google email that is always Super Admin (server only, cannot be demoted/suspended/deleted) |
| `CRON_SECRET` | Shared secret for `/api/cron/*` (Bearer token) |
| `ENCRYPTION_KEY` | 64 hex chars (32 bytes) for secrets stored in Site Settings |
| `NEXT_PUBLIC_FIREBASE_*` | Public Firebase web config, VAPID key and Analytics measurement ID (optional, see `docs/firebase-push.md` and `docs/firebase-analytics.md`; Remote Config and Performance reuse the web config) |
| `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` | Firebase service account (server secret, optional) |

Generate `NEXTAUTH_SECRET` and `CRON_SECRET` with
`openssl rand -hex 32`, and `ENCRYPTION_KEY` with
`openssl rand -hex 32` (64 hex chars). Generate `ENCRYPTION_KEY`
once and never rotate it without re-encrypting stored secrets.

Google Cloud Console: add the production URL as an authorised
redirect URI, `https://<domain>/api/auth/callback/google`, next to
the local `http://localhost:3000/api/auth/callback/google`.

## Host trust (UntrustedHost)

Auth.js refuses `/api/auth/*` in production unless the request
host is trusted (`[auth][error] UntrustedHost`). HatBadal decides
this in `src/lib/auth-trust-host.ts`, in this order:

1. `AUTH_TRUST_HOST` set: parsed as a real boolean
   (`true`/`1`/`yes`/`on`, `false`/`0`/`no`/`off`) and always
   wins. (Auth.js itself reads this env by truthiness, so the
   string `"false"` would trust every host there; the explicit
   parse fixes that.)
2. `AUTH_URL` or `NEXTAUTH_URL` set: that origin is pinned by
   env and trusted. This is the recommended setup for a custom
   domain, and it also makes a local production run work:
   `NEXTAUTH_URL=http://localhost:3000` in `.env.local`, then
   `npm run build && npm start`. (Auth.js inference alone
   ignores `NEXTAUTH_URL` for trust, which is what caused the
   localhost UntrustedHost error.)
3. Vercel (or Cloudflare Pages): the platform host is trusted
   automatically. No env var needed on Vercel, with or without
   a custom domain, though setting `NEXTAUTH_URL` to the custom
   domain is still recommended so callback URLs are pinned.
4. `next dev`: trusted.
5. Anything else (production self-host, no pinned URL, no
   opt-in): not trusted, on purpose. Trusting the `Host`
   header blindly in production lets a spoofed Host poison auth
   callback URLs. Either pin `NEXTAUTH_URL`/`AUTH_URL` to the
   real origin (preferred), or, behind a reverse proxy that
   sanitises `Host`, set `AUTH_TRUST_HOST=true` knowingly.

## Deploy steps

1. Push work to the `muse` branch.
2. Review, then merge `muse` into `main` (pull request or fast-forward).
3. Vercel auto-deploys `main`. The `postinstall` script runs
   `prisma generate`, so the Prisma client is built during deploy.
4. Confirm the deploy in the Vercel dashboard, then open the site
   set `SUPER_ADMIN_EMAIL` to your Google email, and sign in
   with Google using that email to become Super Admin.

## Cron

`vercel.json` schedules two jobs:

```json
{
  "crons": [
    { "path": "/api/cron/expire-reservations", "schedule": "0 * * * *" },
    { "path": "/api/cron/cleanup", "schedule": "0 3 * * *" }
  ]
}
```

Every hour the first expires reservations older than 72 hours (they
become ASSUMED_SOLD, stamped with `assumedSoldAt`, and the seller is
notified). Daily at 03:00 UTC the cleanup job deletes push tokens
not seen for the configured retention (Site Settings > Cleanup,
`cleanup_push_token_stale_days`, default 90) after unsubscribing
them from the `all_users` topic, and deletes uploaded images of
SOLD / ASSUMED_SOLD listings past the sold retention
(`cleanup_sold_image_days`, default 30, counted from `soldAt` or
`assumedSoldAt`), and deletes orphan uploads: photos uploaded
but never saved into a listing, blog post, gallery item or the
logo/favicon, once they are older than
`cleanup_orphan_upload_hours` (default 24, 0 turns it off), and
expired login sessions (`Session` rows past their `expires` time,
oldest first, batch 500, counted as `expiredSessionsDeleted`;
live sessions are never touched and there is no admin setting for
this), and resolved or dismissed reports older than
`cleanup_report_resolved_days` (default 90, range 0 to 365, 0
turns it off, batch 500, counted as `resolvedReportsDeleted`;
open and escalated reports are never auto-deleted). A referenced file is never deleted; the run double-checks listing
images, blog cover and content, gallery items and site settings
first and marks a used file attached instead. Listing records
stay; the page falls back to the generated cover. All batches
are limited and idempotent, and each run audit-logs counts as `cleanup.run`. Admins can also run it now
from Site Settings > Cleanup (permission `site_settings.technical`,
TOTP window required). The route requires
`Authorization: Bearer <CRON_SECRET>`; Vercel Cron sends its own
header, so set `CRON_SECRET` in Vercel and the route accepts it.
The route is a plain Route Handler (dynamic by default); do not add
`export const dynamic = "force-dynamic"` or
`export const runtime = "nodejs"` — both are incompatible with
`cacheComponents`.

## Database

The database is a separate Neon Postgres database for HatBadal
only. Schema changes are applied with `npx prisma db push` from a
machine that can reach Neon (the user's Mac) — never `prisma
migrate`; this project has no migration files, by rule. After a
schema change, run `npm run db:seed` only for a fresh database
(it reseeds settings, categories, locations and flags).

## After the first deploy

1. Sign in with Google using the `SUPER_ADMIN_EMAIL` account
   (that account becomes Super Admin; nobody can demote it).
2. Admin > Site Settings: fill in the Technical settings — storage
   (Neon Object Storage or Cloudflare R2) and test it with the
   "Test storage connection" button, Telegram bot (see
   `docs/telegram.md`), bKash number.
3. Admin > Areas: enable the areas where the service launches
   (all areas seed as INACTIVE).
4. Admin > MCP Keys: create a key if an MCP client is used.
5. Post a test listing as a normal user, approve it from Admin >
   Review (and from Telegram, once the bot is set up).

## Email notifications

Site Settings > Technical > SMTP holds the master switch
(`email_notifications_enabled`, default off) and one toggle per
event, all default off: new proposal, proposal accepted, tutor
contact request, tutor application, tutor match, listing
approved and listing rejected. Email is sent only when the master
switch and that event toggle are both on, SMTP is configured, and
the user has not opted out in their profile. Turn on only the
events worth the SMTP quota. The same card holds the hourly
caps: test emails per admin (`email_test_max_per_hour`, default
50) and notification emails per user (`email_user_max_per_hour`,
default 20). Set either to 0 to disable that cap.
