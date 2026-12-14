# HatBodol — Database setup

Run these steps on the user's Mac (or any machine where
`binaries.prisma.sh` is reachable) or on Vercel. They do NOT work in
the Muse VM right now: the Prisma engine download from
`binaries.prisma.sh` is reset there (ECONNRESET, retried for Prisma
6 and 7).

## 1. Create the Neon database

1. In the Neon console, create a NEW project / database for HatBodol
   only. Do not share the Trivia World database.
2. Copy the pooled connection string (the `-pooler` host) and the
   direct connection string (no pooler).

## 2. Env (local)

```bash
cp .env.example .env.local
```

Fill in ONLY these secrets in `.env.local`:

- `DATABASE_URL` — pooled Neon connection string
- `DIRECT_URL` — direct Neon connection string
- `NEXTAUTH_URL` — `http://localhost:3000` (also pins/trusts the
  Auth.js host, so a production `npm run build && npm start` on
  localhost works without UntrustedHost; see docs/deploy.md
  "Host trust". `AUTH_TRUST_HOST=true` is the alternative only
  when no URL is pinned)
- `NEXTAUTH_SECRET` — `openssl rand -base64 32`
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — Google Cloud OAuth,
  redirect URI `http://localhost:3000/api/auth/callback/google`
- `CRON_SECRET` — `openssl rand -base64 32`
- `ENCRYPTION_KEY` — `openssl rand -hex 32`

> ENCRYPTION_KEY must be a REAL 64-hex key. The value in
> `.env.example` is intentionally empty: a placeholder word fails the
> 64-hex check. Without a valid key, TOTP setup fails with HTTP 500
> (the setup screen now says so plainly) and every encrypted Site
> Settings secret (SMTP password, Telegram token, storage keys) fails
> too. Set it once and never change it afterwards: changing it makes
> previously encrypted stored secrets undecryptable.

Everything else (SMTP, Telegram, storage, bKash, site copy, colours)
is configured from Site Settings after the first login.

## 3. Install, generate, migrate, seed

```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

No migration files, ever. The schema in `prisma/schema.prisma` is the
single source of truth; `prisma db push` creates / updates the tables
directly from it. Do not run `prisma migrate` on this project.

Seed creates: categories, the Mymensingh address tree, limits, module
flags (Books locked ON, the rest OFF), default Site Settings, the
permissions list and the system Moderator role.

## 4. First login

Set `SUPER_ADMIN_EMAIL` in the server environment to your
Google email, then sign in with Google using that email: the
account becomes Super Admin and nobody can demote, suspend or
delete it from the panel. Everyone else is a plain USER until
a Super Admin changes their role. There is no first-user
promotion, so signing in first with any other account gives
no admin access.

## 5. Vercel

Set the same env vars in the Vercel project (Production + Preview).
`postinstall` runs `prisma generate` during the build. Set
`DATABASE_URL` to the pooled Neon string and `DIRECT_URL` to the
direct string. Add a Vercel Cron job for
`/api/cron/expire-reservations` (hourly) with header
`Authorization: Bearer <CRON_SECRET>`, or use `vercel.json` in this
repo, which already declares that cron.
