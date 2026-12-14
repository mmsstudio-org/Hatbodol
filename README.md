This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Branch flow

All changes follow this promotion path — never commit directly to `main` or `dev`:

```text
any branch  →  stage  →  dev  →  main
             (CI/CD runs here)
```

| Branch | Purpose | Rules |
|---|---|---|
| `feature/*`, `fix/*`, `chore/*`, `hotfix/*` | Day-to-day work | Branch from `dev`; open a PR into `stage` |
| `stage` | Integration + CI/CD | Every PR runs lint, typecheck, tests, and build here. Merge only when green. |
| `dev` | Pre-production review | Promoted from `stage`; smoke-test the full flow |
| `main` | Production | Promoted from `dev` only; protected, no direct pushes |

**Promotion rules**

1. Create a working branch from `dev` (e.g. `feature/totp-backup-codes`).
2. Open a pull request into `stage`. CI/CD runs automatically on `stage`.
3. After CI/CD passes and the change is reviewed, promote `stage → dev`.
4. Smoke-test on `dev`, then promote `dev → main` for production.
5. Hotfixes may branch from `main`, but must be merged back into `stage` and `dev` immediately after release.

> CI/CD is wired to the `stage` branch. A red pipeline blocks promotion to `dev` and `main`.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
