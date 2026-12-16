# হাতবদল · HatBodol

Bangladesh-based free community platform: a peer-to-peer marketplace for students. Buy and sell
used books commission-free, meet face to face, and find tutors. The platform is
only a connector: deals happen in person, and no advance payment is ever
needed.

Live: https://hatbodol.sabbirmms.com

## What it does

- **Used books** (always on): post a book with photos, buyers send a proposal
  with an offer price and meetup point, the seller reserves one buyer for 72
  hours, contact details are shared only after the seller accepts.
- **Optional sections**, each switched on or off from the admin panel:
  new books, mess seats, household items, mess-leaving bundle, giveaway,
  book swap, and **tutors** (tutor profiles with document verification, fee
  packages, guardian "tutor wanted" posts, and matching suggestions).
- **Blog and gallery** with rich text, managed from the admin panel or MCP.
- **Safety first**: public listings never show name, address, or phone;
  meetup guidance, reporting, and a clear "do not pay in advance" notice.
- **Bengali and English** UI (one language at a time), Light / Gray / Dark
  themes, mobile-first with a bottom navigation bar.
- **Voluntary support** by manual mobile payment with transaction ID
  verification on the server. The platform is free to use.
- **Professional share cards**: every public page (home, listings, blog,
  tutors, sections) generates a 1200x630 Open Graph / Twitter image, so links
  look right on Facebook, WhatsApp, X, and Google. After changing a title or
  image, refresh Facebook's copy with the Sharing Debugger ("Scrape Again").

## Tech stack

- Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- Tailwind CSS 4, Lucide icons, Hind Siliguri + Noto Serif Bengali
- PostgreSQL (Neon) via Prisma 6
- NextAuth (Auth.js) with Google sign-in only
- S3-compatible object storage (multiple providers, one active for uploads)
- Firebase Cloud Messaging (push), Analytics, Performance, Remote Config
  (maintenance mode)
- Telegram bot for admin review, Relay-compatible SMS for phone OTP
- MCP server (`/api/mcp`) with scoped API keys for admin automation
- Deployed on Vercel

## Branch flow

```text
muse  →  stage  →  dev  →  main
work     CI       preview  production
```

| Branch | Purpose |
|---|---|
| `muse` | Day-to-day development work |
| `stage` | CI runs here: lint, typecheck, tests, build |
| `dev` | Vercel preview deployment for review |
| `main` | Production deployment |

Vercel deploys only `dev` (preview) and `main` (production), see
`vercel.json`. No other branch creates a deployment.

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in your own values
npx prisma db push           # create/update tables from prisma/schema.prisma
npm run db:seed              # seed locations, categories, defaults
npm run dev
```

Open http://localhost:3000.

Notes:

- **No migrations.** `prisma/schema.prisma` is the single source of truth and
  `npx prisma db push` applies it directly. Never run `prisma migrate`, and
  never use `--force-reset` for a schema push (it wipes settings and
  accounts). A full reset is only for a throwaway database:
  `npx prisma db push --force-reset` then `npm run db:seed`.
- Seeding is idempotent: re-running it never duplicates defaults and never
  overwrites values the admin changed.
- Optional demo data for local testing only: `npm run db:seed:sample`
  (refuses to run in production). See `docs/sample-data.md`.
- Areas seed inactive. An admin activates only the areas where the service
  is available, from Admin → Areas.

## Environment variables

Only secrets and connection values live in env. Everything else (site texts,
logo, colours, storage providers, SMTP, Telegram, payment verification, SMS,
limits) is managed in the admin Site Settings and stored in the database.

Required in `.env.local` (see `.env.example` for the full list):

- `DATABASE_URL`, `DIRECT_URL`: Postgres pooled and direct connection URLs
- `NEXTAUTH_URL`, `NEXTAUTH_SECRET`: auth base URL and secret
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`: Google sign-in
- `SUPER_ADMIN_EMAIL`: this Google account becomes Super Admin on login
- `ENCRYPTION_KEY`: 64 hex characters (`openssl rand -hex 32`). Set it once
  and never change it, or stored secrets become unreadable
- `CRON_SECRET`: protects the cron endpoints

Optional: Firebase web config (`NEXT_PUBLIC_FIREBASE_*`), VAPID key, and
server credentials (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`,
`FIREBASE_PRIVATE_KEY`) for push notifications, analytics, performance, and
maintenance mode. Without them the site still works; those features stay off.

In production, `NEXTAUTH_URL` must be the real HTTPS domain so auth trusts
the host. For a production build on localhost, set `AUTH_TRUST_HOST=true`.

## Admin panel

- Roles: User, Admin, Super Admin, plus dynamic roles with per-section
  permissions. Only Super Admin (or a granted role) opens Site Settings,
  Documentation, Roles, and MCP Keys.
- Admins must set up TOTP two-factor; sensitive actions (settings save,
  deletes, key reveal) need a fresh code. Users can be required to use 2FA
  too, from Site Settings.
- Site Settings are split into Site Info, Texts, and Technical pages.
  Homepage copy, footer, social links, logo, and favicon all come from
  settings, not hard-coded text.
- Review queue with Telegram approve/deny, reports, users with suspend
  history, donations, audit log with retention cleanup, system notices,
  marquee notice bar, and push broadcast.

## Useful commands

```bash
npm run dev          # development server
npm run build        # production build
npm run lint         # ESLint
npm run typecheck    # next typegen + tsc --noEmit
npm test             # unit tests
npm run db:seed      # seed defaults (idempotent)
```

## Documentation

- `docs/api.md`: API reference (also served in Admin → Documentation)
- `docs/db-setup.md`: database setup
- `docs/deploy.md`: Vercel deployment
- `docs/seo.md`: SEO, share cards, and verification files
- `docs/mcp.md`: MCP server and scoped keys
- `docs/tutors.md`: tutor section
- `docs/telegram.md`: Telegram review bot
- `docs/firebase-push.md`, `docs/firebase-analytics.md`: Firebase setup
- `docs/cache.md`, `docs/rate-limits.md`: caching and rate limiting
- `docs/sample-data.md`: local demo data

## Project notes

- Location hierarchy is Division → District → Upazila → Area. Cards show
  area + upazila, detail pages add the district, because area names repeat
  across the country.
- Content images render whole inside a 16:9 frame (no cropping); blog cards
  are the one exception. Uploads are optimised to WebP on the client and
  again on the server.
- Phone verification is an admin toggle: when required, nobody can post
  without a verified phone; when off, saving a number is enough.
- Cleanup crons remove stale push tokens, sold-listing images, orphan
  uploads, and old notifications, all with admin-set retention.
