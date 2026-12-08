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
- `NEXTAUTH_URL` — `http://localhost:3000`
- `NEXTAUTH_SECRET` — `openssl rand -base64 32`
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — Google Cloud OAuth,
  redirect URI `http://localhost:3000/api/auth/callback/google`
- `CRON_SECRET` — `openssl rand -base64 32`
- `ENCRYPTION_KEY` — `openssl rand -hex 32`

Everything else (SMTP, Telegram, storage, bKash, site copy, colours)
is configured from Site Settings after the first login.

## 3. Install, generate, migrate, seed

```bash
npm install
npx prisma generate
npx prisma migrate deploy
# or, for local dev: npx prisma migrate dev --name init
npm run db:seed
npm run dev
```

`prisma/migrations/0001_init/migration.sql` is the hand-written
initial migration matching `prisma/schema.prisma`. If you run
`prisma migrate dev` instead, Prisma will generate its own migration;
do not apply both.

Seed creates: categories, the Mymensingh address tree, limits, module
flags (Books locked ON, the rest OFF), default Site Settings, the
permissions list and the system Moderator role.

## 4. First login

The first user to sign in with Google becomes Super Admin
automatically. Everyone after that is a plain USER until a Super
Admin changes their role.

## 5. Vercel

Set the same env vars in the Vercel project (Production + Preview).
`postinstall` runs `prisma generate` during the build. Set
`DATABASE_URL` to the pooled Neon string and `DIRECT_URL` to the
direct string. Add a Vercel Cron job for
`/api/cron/expire-reservations` (hourly) with header
`Authorization: Bearer <CRON_SECRET>`, or use `vercel.json` in this
repo, which already declares that cron.
