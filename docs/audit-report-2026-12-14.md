# HatBodol — Full Site Audit Report

**Project:** HatBodol (`hat-bodol`)
**Stack:** Next.js 16.4.6 (App Router, `cacheComponents`), React 19.3, Prisma 6.19, NextAuth 5 beta (database sessions), TanStack Query 5, Tailwind 4, TypeScript strict
**Audit date:** 14 December 2026
**Auditor:** Automated deep audit (code + configuration + build)
**Scope:** Entire repository — `src/`, `prisma/`, configuration, build scripts, public assets, API surface, auth/admin gates, MCP server, Telegram/webhook integrations, uploads/storage, UI/UX and accessibility.
**Code changes:** **None.** This document is report-only, pending approval.

---

## 0. How to read this report

| Field | Meaning |
|---|---|
| **ID** | Stable finding identifier (`SEC-xx`, `QUAL-xx`, `UI-xx`, `DATA-xx`). |
| **Severity** | `Critical` / `High` / `Medium` / `Low` / `Info`. |
| **Location** | Exact file(s) and line(s) to open. |
| **Evidence** | What the code actually does (quoted or summarised). |
| **Impact** | What an attacker, bug, or user experiences. |
| **Reproduction** | Minimal steps to observe the issue. |
| **Fix** | Concrete, code-level remediation. |
| **Verify** | How to prove the fix worked. |

**Severity rubric**

- **Critical** — direct, unauthenticated compromise of data or moderation; cross-tenant data loss.
- **High** — authenticated privilege escalation, credential exposure, exploitable in production with real impact.
- **Medium** — meaningful security/quality weakness requiring specific conditions, or production-readiness blocker.
- **Low** — hardening, consistency, privacy, or maintainability.
- **Info** — observation / recommended practice.

---

## 1. Executive summary

The codebase is **well-structured and unusually disciplined** for its size: every admin route is guarded through a single `adminSession()` helper, sensitive actions use a TOTP window, the Prisma schema is coherent, caching has a deliberate tag-based design, and comments explain intent. There are **no SQL injection or obvious XSS sinks**, secrets at rest are encrypted with AES-256-GCM, and uploads are re-encoded server-side.

However, the audit found **2 Critical**, **6 High**, **11 Medium**, and **8 Low** issues. The most serious are **not** in the UI — they are trust-boundary gaps where client-supplied data is persisted and later used in destructive operations:

1. **`SEC-01` — Telegram moderation webhook is unauthenticated when the secret is blank**, and the secret is also accepted as a URL query parameter. Anyone who learns the endpoint can approve or reject listings.
2. **`SEC-02` — Listing images trust a client-supplied `storageKey`, `providerId`, and `url`.** On listing deletion or sold-image cleanup, the server calls `deleteObject(storageKey, providerId)`, which can delete **another user's stored file** (cross-tenant IDOR / data loss). The same fields also allow arbitrary external image URLs.

Production readiness is blocked by three additional classes:

- **`QUAL-01`** — `npm run typecheck` fails with 6 errors, so `tsc --noEmit` (and any CI that runs it) is red.
- **`QUAL-02`** — `npm run lint` fails only because the `!-template/` design mock is not ignored (66 errors outside `src`), which makes lint unusable as a gate.
- **`SEC-04`** — no security headers / CSP are configured in `next.config.ts`.

Everything below is fixable without a rewrite. A phased plan is in **§12**.

### 1.1 Findings at a glance

| ID | Severity | Area | Title |
|---|---|---|---|
| SEC-01 | **Critical** | Telegram | Webhook accepts unauthenticated updates when secret is empty; secret also in query string |
| SEC-02 | **Critical** | Listings / Storage | Client-controlled `storageKey`/`providerId`/`url` enables cross-tenant file deletion and arbitrary image URLs |
| SEC-03 | High | MCP | API key accepted via `?key=` query parameter — **feature retained by owner; add expiry/rotation/redaction** |
| SEC-04 | High | Config | No CSP / security headers (`X-Frame-Options`, HSTS, Referrer-Policy, etc.) |
| SEC-05 | High | Rate limiting | Limiter fails open; trusts first `X-Forwarded-For` (spoofable) |
| SEC-06 | High | Auth | First-user Super Admin assignment is race-prone (`count === 1`) |
| SEC-07 | High | Build | `npm run typecheck` fails with 6 TypeScript errors |
| SEC-08 | High | Ops | No automated tests, no CI workflow, no lint/type gate |
| SEC-09 | Medium | Reports | Report endpoint leaks existence/state of any listing or user ID |
| SEC-10 | Medium | Admin | Admin phone `PATCH verified` lacks the TOTP window that `DELETE` requires |
| SEC-11 | Medium | Proposals | Proposal send lacks seller-suspended and module-disabled checks |
| SEC-12 | Medium | Proposals | `offerPrice` has no upper bound (and no integer/overflow guard) |
| SEC-13 | Medium | Storage | `markStoredFilesAttached` matches any user's PENDING key/URL (cleanup bypass) |
| SEC-14 | Medium | CSRF | State-changing JSON APIs do not verify `Origin`/`Sec-Fetch-Site` |
| SEC-15 | Medium | Uploads | `kind` is not enforced; MIME is trusted before re-encode |
| SEC-16 | Medium | UI | Most modals lack `role="dialog"`, `aria-modal`, focus trap, and scroll lock |
| SEC-17 | Medium | UI | Several `<img>` elements have no `alt`; `target="_blank"` without `rel` |
| SEC-18 | Medium | Lint | `npm run lint` fails on `!-template/` (66 errors) |
| SEC-19 | Low | UI | 134 `<button>` elements omit `type`; `key={i}` in mutable lists |
| SEC-20 | Low | Images | Non-Drive images render as raw `<img>` (no optimisation, arbitrary host) |
| SEC-21 | Low | Cache | `cacheComponents` + `partialPrefetching` are experimental flags |
| SEC-22 | Low | Data | `Listing.reservedProposalId` has no explicit delete policy; user deletion is blocked by restrictive relations |
| SEC-23 | Low | Privacy | Telegram secret and MCP key can appear in access logs / referrers |
| SEC-24 | Low | Config | `.env.example` intentionally ships `ENCRYPTION_KEY=""`; first-run TOTP/settings throw 500 |
| SEC-25 | Low | Repo | `src/components/Providers.tsx` and `providers.tsx` are the same inode (case-insensitive FS) |
| SEC-26 | Info | Architecture | No `middleware.ts`; protection is per-route/per-layout only |
| SEC-27 | Medium | TOTP | No backup/recovery codes and no self-service 2FA disable (admins must stay enabled) |

---

## 2. Scope and methodology

### 2.1 What was reviewed

- **Routing & pages:** `src/app/**` — public shop, listings, proposals, profile, settings, my-listings, notifications, blog, gallery, support, donations, admin panel.
- **API routes:** all `src/app/api/**/route.ts` — auth, listings, proposals, uploads, reports, phone/OTP, push, cron, Telegram, MCP, admin, settings, storage, roles.
- **Libraries:** `src/lib/**` — auth guards, permissions/roles, TOTP, encryption, rate limiting, storage, media, listings, proposals, users, phone, notifications, push, SMS, Telegram, blog, SEO, cache tags.
- **Data layer:** `prisma/schema.prisma` (~955 lines), indexes, relations, delete behaviour.
- **Configuration:** `next.config.ts`, `vercel.json`, `.env.example`, `package.json`, `eslint.config.mjs`, `tsconfig.json`.
- **UI components:** shells, modals, galleries, uploaders, admin components, skeletons, error/loading states.

### 2.2 Techniques

1. **Manual code review** of every route handler and library (trust boundaries first).
2. **Static analysis:** `npx eslint src`, `npm run lint`, `npm run typecheck`.
3. **Data-flow tracing** for client input → Prisma write → later destructive/read operation.
4. **Configuration review** against OWASP ASVS / Next.js production guidance.
5. **UI/a11y spot checks:** dialogs, images, links, forms, keyboard paths.

### 2.3 Out of scope / not executed

- Live penetration testing against a running deployment.
- Load testing.
- Third-party vendor account review (Telegram bot, storage provider IAM, Google OAuth consent screen).
- Database migration history verification.
- Visual regression / cross-browser rendering.

These are recommended in **Phase 4** (§12).

---

## 3. Architecture snapshot (for context)

```
Browser
  │
  ├── Next.js App Router (RSC + client components)
  │     ├── SiteShell / AdminShell  (client-side gates)
  │     ├── TotpAccountGate / MaintenanceGate  (client-side UX gates)
  │     └── Providers (SessionProvider + TanStack Query)
  │
  ├── Route Handlers  /api/**
  │     ├── auth()                 → NextAuth database session
  │     ├── adminSession()         → role + dynamic permissions + mandatory TOTP
  │     ├── sensitiveGate()        → 15-minute TOTP window
  │     └── checkRateLimit()       → DB-backed sliding window
  │
  ├── Prisma → Neon Postgres (pooled)
  │
  └── External: Google OAuth, Telegram Bot API, S3-compatible storage,
                Firebase (push/analytics/remote config), SMS gateway, bKash
```

**Key design decisions observed**

- Single Prisma client via `src/lib/db.ts` global cache (serverless-safe).
- Tag-based public caching with `revalidatePublic()` on mutations.
- Secrets encrypted at rest; env wins over DB for secret settings.
- Admin/TOTP gates centralised — a strong pattern that limits inconsistency.
- MCP keys: hash + encrypted copy + prefix; scopes split read/serious.

**Where the model breaks down**

- The client is trusted for **image provenance** (`storageKey`, `providerId`, `url`) — `SEC-02`.
- Some integrations have **fail-open defaults** (Telegram secret, rate limiter) — `SEC-01`, `SEC-05`.
- **No global middleware**; each route must remember its guard — `SEC-26`.

---

## 4. Critical findings

### SEC-01 — Telegram webhook is unauthenticated when the secret is blank

**Severity:** Critical
**Area:** Telegram moderation
**Location:** `src/app/api/telegram/webhook/route.ts:42-62`, `src/lib/telegram.ts:39-50`

**Evidence**

```ts
// src/app/api/telegram/webhook/route.ts
const cfg = await getTelegramConfig();
...
// Verify the webhook when a secret is configured.
if (cfg.webhookSecret) {
  const url = new URL(request.url);
  const querySecret = url.searchParams.get("secret") ?? "";
  const headerSecret =
    request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
  if (querySecret !== cfg.webhookSecret && headerSecret !== cfg.webhookSecret) {
    ... 401
  }
}
```

The secret is read from Site Settings (`telegram_webhook_secret`, default `""`). When it is empty — which is the default and the documented first-run state — **the entire verification block is skipped**. The handler then processes `approve:<listingId>` / `decline:<listingId>` callbacks and mutates listing status.

Additionally:

- The secret is accepted as **`?secret=` in the URL**, so it leaks into proxy/CDN access logs, browser history, and `Referer` headers.
- Comparison uses plain `!==` (not constant-time; low practical risk over HTTPS, but easy to harden).

**Impact**

An unauthenticated attacker who discovers `POST /api/telegram/webhook` can send:

```json
{ "callback_query": { "id": "x", "data": "approve:<any-listing-id>" } }
```

and move a listing from `REVIEW`/`REJECTED` to `ACTIVE`, or decline an active listing, without any admin action. The route also calls `answerTelegramCallback()` and edits Telegram messages, which may fail but does not prevent the DB mutation. This is a **moderation bypass** and a **integrity attack** on the marketplace.

**Reproduction**

1. Fresh install where `telegram_webhook_secret` is empty (default).
2. Create a listing in `REVIEW` (or pick any known listing id).
3. `curl -X POST https://host/api/telegram/webhook -H 'content-type: application/json' -d '{"callback_query":{"id":"1","data":"approve:<id>"}}'`.
4. Observe the listing becomes `ACTIVE` and the audit/Telegram event log shows a webhook decision.

**Fix (short term)**

1. **Fail closed**: if `telegram_webhook_secret` is empty, return `503` (or `401`) and record an event — never accept updates.
2. Remove `?secret=` support; accept **only** the `X-Telegram-Bot-Api-Secret-Token` header.
3. Use `crypto.timingSafeEqual` on equal-length buffers.
4. When the admin presses “Set webhook”, **require** a non-empty secret and generate one if missing.

**Fix (long term)**

- Add a webhook-specific rate limit and a maximum body size.
- Reject updates whose `callback_query.message.chat.id` is not the configured admin chat.
- Consider a signed, short-lived nonce in the callback payload for destructive actions.

**Verify**

- With no secret configured: `curl` returns `503`/`401`; listing unchanged.
- With secret configured: header-only works; query-param returns `401`.
- Audit log records `webhook_callback` failure.

---

### SEC-02 — Client-controlled image provenance enables cross-tenant file deletion

**Severity:** Critical
**Area:** Listings, storage, cleanup
**Location:** `src/app/api/listings/route.ts:288-320`, `src/app/api/listings/[id]/resubmit/route.ts:203-254`, `src/lib/cleanup.ts:97-104`, `src/lib/storage.ts:296-318`

**Evidence**

Listing create accepts any non-empty `url` and stores the client's `storageKey` and `providerId` as-is:

```ts
// src/app/api/listings/route.ts
if (img.source === "drive") {
  const direct = driveDirectUrl(img.url);
  if (!direct) return err("Invalid Google Drive link", 400);
  images.push({ url: direct, source: "DRIVE" });
} else {
  images.push({
    url: img.url,                       // ← any string, any host
    source: "UPLOAD",
    storageKey:
      typeof img.storageKey === "string" ? img.storageKey : undefined, // ← client value
    providerId:
      typeof img.providerId === "string" ? img.providerId : undefined, // ← client value
    ...
  });
}
```

Resubmit is even looser:

```ts
// src/app/api/listings/[id]/resubmit/route.ts
const direct = driveDirectUrl(img.url) ?? img.url; // ← falls back to arbitrary URL
```

On listing hard delete / sold-image cleanup:

```ts
// src/lib/cleanup.ts
async function deleteImageFile(img: ListingImageRow): Promise<void> {
  if (img.source === "DRIVE") return;
  if (img.storageKey) {
    await deleteObject(img.storageKey, img.storageProviderId); // ← deletes by client key
  } else {
    await deleteObjectByUrl(img.url, img.storageProviderId);
  }
}
```

```ts
// src/lib/storage.ts
export async function deleteObject(key, providerId) {
  ...
  if (!recordedId) return false;
  const all = await getAllStorageProviders();
  const provider = all.find((p) => p.id === recordedId) ?? null;
  if (!provider || provider.deletedAt) return false;
  if (!isProviderConfigured(provider)) return false;
  await deleteRaw(provider, key);          // ← no ownership / prefix check
  await db.storedFile.deleteMany({ where: { key } });
  return true;
}
```

**Impact**

Three distinct issues:

1. **Cross-tenant file deletion (IDOR / data loss).** A malicious seller can create a listing image with `source: "UPLOAD"`, `storageKey: "<victim's key>"`, `providerId: "<active provider id>"`. Keys are discoverable from public image URLs (`/listings/uploads/<userId>/<uuid>.webp`) or from their own uploads. When the malicious listing is deleted by an admin (or cleaned up after being sold), `deleteObject` removes the **victim's file** from the bucket and deletes the victim's `StoredFile` row. Because `deleteObject` does not check `uploadedById`, there is no tenant boundary.
2. **Arbitrary external image URLs.** Any `https://evil.example/tracker.gif` is persisted and rendered to every visitor as a listing photo. This enables tracking pixels, mixed-content/deceptive content, and (if a `javascript:`/`data:` sink ever appears) future injection paths. `OptimizedImage` renders non-Drive URLs as a plain `<img>`, so the URL is used verbatim.
3. **Stored XSS surface via `url`.** `src` on `<img>` does not execute `javascript:`, so this is not XSS today — but the same field is used in OG metadata and `BlogContent`/rich text in other paths, so it is a latent sink.

**Reproduction (cross-tenant deletion)**

1. As user A, upload an image; copy its `storageKey` from the returned URL/DB.
2. As user B, `POST /api/listings` with:
   ```json
   { "images": [{ "url": "https://x/y.png", "source": "upload", "storageKey": "<A-key>", "providerId": "<A-provider-id>" }] }
   ```
3. As admin, delete B's listing.
4. Observe A's object is gone from the bucket and A's `StoredFile` row is deleted.

**Fix (short term)**

1. **Never trust client provenance.** In create/resubmit, for `source !== "drive"`:
   - Require `storageKey` and look up the `StoredFile` row by `key` **and** `uploadedById === session.user.id` **and** `status === "PENDING"`.
   - Derive `url`, `providerId`, `sizeBytes`, `width`, `height` from that row — ignore all client-supplied values.
   - If no owned row matches, reject with `400`.
2. **Validate arbitrary URLs** (if external URLs remain allowed): require `https:`, reject `javascript:`/`data:`/`file:`, and maintain an allow-list of hosts (Drive + configured storage base URLs). Prefer removing external URL support entirely.
3. **Harden `deleteObject`**: accept an optional `expectedUploaderId`; refuse to delete a `StoredFile` whose `uploadedById` differs. Add a key prefix check (`listings/uploads/<userId>/`).

**Fix (long term)**

- Introduce an `ImageAsset` table or signed upload token:
  - `POST /api/uploads` returns `{ assetId, token }`.
  - Listing create accepts only `assetId`; the server resolves everything.
- Add a DB constraint / trigger that `ListingImage.storageKey` must exist in `StoredFile` owned by the listing's seller.

**Verify**

- Attempting to attach another user's key returns `400`.
- Deleting a listing deletes only its own uploader's files.
- `storageKey` from client is ignored in a regression test.

---

## 5. High findings

### SEC-03 — MCP API key accepted in the URL query string (feature retained)

**Severity:** High — **accepted risk / mitigated by design**
**Location:** `src/app/api/mcp/route.ts:8-9, 27-31`, `src/lib/mcp-keys.ts` (`extractMcpKey`)

> **Owner decision:** `?key=` is a required integration surface (Claude and other MCP clients use it as an easy "auxiliary wire"). It **must not be removed**. The remediation below keeps it and reduces the risk.

**Evidence**

```ts
// src/app/api/mcp/route.ts
// Authentication, two ways (either works):
//   1. URL-based:  /api/mcp?key=hb_mcp_...
//   2. Header-based: Authorization: Bearer hb_mcp_...
```

**Impact**

MCP keys are long-lived, high-privilege credentials (read scopes by default; serious scopes when granted). A key in a URL is routinely captured by:

- Reverse proxies / CDN / Vercel access logs,
- Browser history and `Referer` headers,
- Monitoring/APM and error trackers,
- Shared screenshots and support tickets.

Anyone with log access can replay the key. Because keys are stateless and valid until revoked, the exposure window equals the key lifetime.

**Fix (keep the feature, reduce the blast radius)**

1. **Keep both** `?key=` and `Authorization: Bearer`. Do **not** deprecate or remove the query form.
2. Add `expiresAt` (`null` = never expire) and let the creator choose: 7 / 30 / 90 days / never.
3. Add `lastUsedAt`, `lastUsedIp` (hashed), and a **Rotate** action that creates a new key and disables the old one atomically.
4. Redact `key`, `secret`, `token`, and `authorization` in access/error logs (`src/lib/log-redact.ts`), including Next.js/Vercel log drains.
5. Send `Referrer-Policy: no-referrer` on `/api/mcp` responses so a key in the URL cannot leak through `Referer`.
6. Optionally add a `Warn` header / UI hint that URL keys are convenient but header keys are safer for shared machines.
7. Rate-limit MCP auth failures per IP to slow key guessing.

**Verify**

- `GET /api/mcp?key=valid` still works (feature preserved).
- `Authorization: Bearer valid` still works.
- Expired key returns `401`; rotated key returns `401` for the old value.
- Logs show `key=[REDACTED]`.

---

### SEC-04 — No security headers / CSP

**Severity:** High
**Location:** `next.config.ts:1-55`, `vercel.json`

**Evidence**

`next.config.ts` defines redirects, images, cache flags, and Turbopack rules — **no `headers()`**. No `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, or `Strict-Transport-Security` is set anywhere in the repo.

**Impact**

- **Clickjacking**: admin and account pages can be framed.
- **MIME sniffing** risks on uploads and API responses.
- **Referrer leakage** of tokens/ids to third parties.
- **No CSP** means any future XSS (e.g. rich-text/blog sanitisation gap) has full impact.
- **No HSTS** leaves a downgrade window on first visit.

**Fix**

Add to `next.config.ts`:

```ts
async headers() {
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://apis.google.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://drive.google.com https://*.googleusercontent.com https:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://fcm.googleapis.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return [{
    source: "/(.*)",
    headers: [
      { key: "Content-Security-Policy", value: csp },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
    ],
  }];
}
```

Notes:

- Next.js inline scripts require `'unsafe-inline'` or a nonce. Prefer a **nonce-based CSP** via middleware/proxy once feasible.
- Test CSP in report-only mode first (`Content-Security-Policy-Report-Only`) to catch Firebase/Google/Tiptap sources.

**Verify**

- `curl -I https://host/` shows all headers.
- CSP report-only has no violations on home, listing, admin, blog editor, and gallery.

---

### SEC-05 — Rate limiter fails open and trusts a spoofable IP

**Severity:** High
**Location:** `src/lib/rate-limit.ts:23-34, 83-124`

**Evidence**

```ts
export function getClientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim(); // ← first hop is client-controlled
    if (first) return first;
  }
  ...
}
...
} catch {
  // Fail open: a limiter DB error must not take the site down.
  return { ok: true, retryAfterSeconds: 0 };
}
```

Also, check-then-insert is non-atomic (acknowledged in comments): a burst can overshoot.

**Impact**

- Any client can rotate `X-Forwarded-For: 1.2.3.<n>` to bypass **IP-based** limits (uploads, reports, proposals, etc.).
- If the database is slow/unavailable, all limits silently disable — exactly when abuse is most likely.
- Burst overshoot allows more attempts than configured.

**Fix**

- Use the platform-provided client IP (`request.ip` when available; on Vercel use `x-real-ip` / the **last** trusted proxy hop, not the first).
- Prefer `cf-connecting-ip` when behind Cloudflare and configure a trusted-proxy allow-list.
- Fail **closed** for sensitive buckets (auth, OTP, reports, uploads) with a short retry; fail open only for low-risk reads.
- Make limiting atomic: `INSERT ... ON CONFLICT` with a counter row, or a Postgres advisory lock, or a single `INSERT ... SELECT` guarded by a `COUNT` subquery.
- Add a `Suspicious` audit event when an IP limit trips repeatedly.

**Verify**

- Spoofed XFF no longer changes the limit key.
- Simulated DB failure returns `429`/`503` for sensitive buckets.
- Concurrent burst test stays within limit ±1.

---

### SEC-06 — First-user Super Admin assignment is race-prone

**Severity:** High
**Location:** `src/auth.ts:54-66`

**Evidence**

```ts
async createUser({ user }) {
  const count = await db.user.count();
  if (count === 1) {
    await db.user.update({ where: { id: user.id }, data: { role: "SUPER_ADMIN" } });
  }
}
```

**Impact**

Two users signing in for the first time within the same window can both observe `count === 1` (one sees the other’s row) and **both become Super Admin**, or neither does (depending on timing). On a fresh production deploy, an attacker who races the intended owner can gain full control. Even without an attacker, the intended owner may fail to become admin.

**Fix**

- Seed the first Super Admin explicitly (`prisma/seed.ts` or a one-time CLI) instead of inferring from a count.
- If automatic promotion is required, do it in a transaction with a unique guard:

```ts
await db.$transaction(async (tx) => {
  const existing = await tx.user.count({ where: { role: { in: ["ADMIN", "SUPER_ADMIN"] } } });
  if (existing === 0) {
    await tx.user.update({ where: { id: user.id }, data: { role: "SUPER_ADMIN" } });
  }
});
```
- Better: a `SystemSetting` row `first_admin_assigned = true` written with a unique constraint, so only one writer wins.
- Require email verification and log `user.first_super_admin` in the audit log.

**Verify**

- Concurrent first-login test (two sessions) yields exactly one Super Admin.
- Fresh seed creates the intended admin deterministically.

---

### SEC-07 — TypeScript build errors

**Severity:** High (production readiness)
**Location:** `src/app/api/admin/mcp-keys/[id]/route.ts:95`, `src/app/api/listings/[id]/resubmit/route.ts:254`, `src/app/api/listings/[id]/route.ts:51`, `src/lib/listings.ts:697`, `src/lib/totp.ts:190`, plus a cascading cast error.

**Evidence**

```
src/app/api/admin/mcp-keys/[id]/route.ts(95,9): error TS2322: Type 'Record<string, unknown>' is not assignable to type 'NullableJsonNullValueInput | InputJsonValue | undefined'.
src/app/api/listings/[id]/resubmit/route.ts(254,7): error TS2322: Type 'string[] | null' is not assignable to type 'NullableJsonNullValueInput | InputJsonValue | undefined'.
src/app/api/listings/[id]/route.ts(51,13): error TS2352: Conversion ... may be a mistake ...
src/lib/listings.ts(697,7): error TS2322: Type 'string[] | null' is not assignable to ...
src/lib/totp.ts(190,7): error TS2322: Type 'Record<string, unknown>' is not assignable to ...
```

**Impact**

- `npm run typecheck` (and any CI that runs `tsc --noEmit`) fails, so the team cannot use type safety as a gate.
- Prisma `Json` fields are being written with `null` or loose `Record<string, unknown>` values. At runtime this can fail (`null` semantics differ from `Prisma.JsonNull`/`DbNull`) or silently store unexpected shapes.
- The `as` cast in `listings/[id]/route.ts:51` hides a real shape mismatch (`proposals: never[]`), which can cause runtime property errors.

**Fix**

- For nullable JSON columns, use `Prisma.JsonNull` / `Prisma.DbNull` explicitly, or omit the field when `null`.
- Type JSON payloads with `Prisma.InputJsonValue` and validate with Zod before writing.
- Replace the `as` cast with a proper Prisma `include`/`select` type or a narrow runtime parser.
- Add `typecheck` to CI and `prebuild`.

**Verify**

- `npm run typecheck` exits `0`.
- `npm run build` succeeds.
- JSON fields round-trip correctly for `null`, arrays, and objects.

---

### SEC-08 — No automated tests, no CI

**Severity:** High (production readiness)
**Location:** repository-wide; `.github/workflows` absent; no `*.test.*` / `*.spec.*`.

**Impact**

- No regression safety for auth, proposals, reservations, uploads, storage deletion, cron, MCP.
- No gate for lint/typecheck/build.
- Security fixes in this report cannot be verified automatically.

**Fix**

- Add GitHub Actions (or equivalent) with jobs: `install → prisma generate → typecheck → lint → test → build`.
- Start with unit tests for pure logic (`proposalSendBlocker`, `soldRevertDeadline`, `driveDirectUrl`, `encryptSecret/decryptSecret`, TOTP window, rate-limit math).
- Add integration tests against a disposable Postgres (Testcontainers / Neon branch) for: listing create → delete (storage ownership), proposal accept/reserve/expire, admin guard matrix, Telegram webhook auth.
- Add Playwright smoke tests for login, post listing, proposal, admin review, and TOTP gate.

**Verify**

- CI is red on a deliberately broken type/test and green on `main`.

---

## 6. Medium findings

### SEC-09 — Report endpoint is a listing/user existence oracle

**Severity:** Medium
**Location:** `src/app/api/reports/route.ts:68-94`

**Evidence**

Any signed-in user can submit a report against any `listingId` or `targetUserId`; the route returns `404` only when the row does not exist, then `201`. It does not require the listing to be `ACTIVE`, visible, or in an enabled module.

**Impact**

- Enumerates whether arbitrary IDs exist (including `REVIEW`, `REJECTED`, `HIDDEN`, `SOLD` listings and suspended users).
- Allows reporting invisible/other-module content, polluting moderation queues.
- Combined with ID patterns, can reveal moderation state.

**Fix**

- Resolve the target through the same visibility policy as the public feed (`ACTIVE`, module enabled, area selected).
- Return a generic `{ ok: true }` for both existing and non-existing targets (or rate-limit aggressively) to avoid the oracle.
- Validate `targetUserId` has an active listing or is otherwise reportable.

**Verify**

- Reporting a `REVIEW` listing returns the same response as a random ID.
- Moderation queue only receives visible content.

---

### SEC-10 — Admin phone verification lacks the TOTP window

**Severity:** Medium
**Location:** `src/app/api/admin/users/[id]/phone/route.ts:11-40` (PATCH) vs `42-56` (DELETE)

**Evidence**

`PATCH` calls `adminSession(true)` and immediately `markPhoneVerified(admin.id, id)`. `DELETE` additionally calls `requireTotpWindow(admin.id)` and returns `403 needTwoFactor`.

**Impact**

An admin session hijack (or a CSRF-ish request with a valid session) can mark an arbitrary user’s phone as verified without the 15-minute step-up check, bypassing phone-based trust (which feeds listing limits/trusted seller logic). Inconsistent step-up also weakens the security model’s predictability.

**Fix**

- Add `sensitiveGate(admin.id)` (or `requireTotpWindow`) to `PATCH` exactly as `DELETE` does.
- Audit-log both actions with actor, target, and TOTP window id.
- Consider making **all** identity/verification mutations step-up gated.

**Verify**

- `PATCH` without a fresh TOTP window returns `403 { needTwoFactor: true }`.
- The client’s `TotpConfirmModal` retry path works for both verbs.

---

### SEC-11 — Proposal send skips seller-suspended and module-disabled checks

**Severity:** Medium
**Location:** `src/lib/proposals.ts:29-90`, `src/app/api/proposals/route.ts:160-260`

**Evidence**

`sendProposal` checks buyer suspension, listing `ACTIVE`, self-proposal, blocks, and count caps. It does **not** check:

- whether the **seller** is suspended,
- whether the listing’s **module** is still enabled,
- whether the listing is still within the module’s selected areas/visibility.

**Impact**

- Buyers can propose on listings owned by suspended sellers or in disabled modules, creating dead-end negotiations and exposing seller contact data on accept.
- Moderation actions (suspend seller, disable module) do not fully take effect for existing proposals.

**Fix**

- In `sendProposal`, load the seller and module:
  ```ts
  const seller = await db.user.findUnique({ where: { id: listing.sellerId }, select: { suspended: true } });
  if (seller?.suspended) throw new Error("This listing is unavailable");
  if (!(await isModuleEnabled(listing.module))) throw new Error("This module is currently disabled");
  ```
- Also apply the module’s `SELECTED_AREAS` scope and `autoHidden`/`REJECTED` state.
- Hide/disable the “Propose” button client-side using the same flags returned by the listing API.

**Verify**

- Suspending the seller makes `POST /api/proposals` return `400/404`.
- Disabling a module blocks new proposals on its listings.

---

### SEC-12 — `offerPrice` has no upper bound

**Severity:** Medium
**Location:** `src/app/api/proposals/route.ts:168-198`; `prisma/schema.prisma` (`offerPrice Int`)

**Evidence**

```ts
const offerPrice = Number(body.offerPrice);
if (!Number.isFinite(offerPrice) || offerPrice < 0) {
  return err("Offer price is required", 400);
}
...
```

No maximum, no integer check, no `Math.round`. Prisma `Int` is 32-bit; `2_147_483_648` overflows. `Number` accepts `1e309` as `Infinity` (caught) but `1e20` is finite and overflows the DB.

**Impact**

- A malformed/hostile proposal can cause a Prisma error (`500`) or store an unintended value.
- Prices displayed in the seller inbox/notifications may be absurd or formatted incorrectly.
- No business cap prevents accidental `1000000000` offers.

**Fix**

- Validate: `Number.isInteger(offerPrice) && offerPrice >= 0 && offerPrice <= MAX_PRICE` (e.g. `10_000_000` taka or a product rule).
- Reject `> listing.price * N` if a sanity cap is desired.
- Apply the same caps in the UI input and in `sendProposal` (defence in depth).
- Add a `CHECK (offer_price >= 0 AND offer_price <= ...)` constraint via migration.

**Verify**

- `offerPrice: 1e20` → `400`.
- `offerPrice: 12.5` → `400` (or rounded by policy).
- DB constraint rejects out-of-range values.

---

### SEC-13 — `markStoredFilesAttached` matches any user’s pending key/URL

**Severity:** Medium
**Location:** `src/lib/storage.ts:237-275`

**Evidence**

```ts
const result = await db.storedFile.updateMany({
  where: {
    status: "PENDING",
    OR: [
      ...(keys.length > 0 ? [{ key: { in: keys } }] : []),
      ...(urls.length > 0 ? [{ url: { in: urls } }] : []),
    ],
  },
  data: { status: "ATTACHED", ... },
});
```

No `uploadedById` condition.

**Impact**

- A user who learns another user’s PENDING key/URL can mark it `ATTACHED`, so the orphan-upload cleanup (`cleanup_orphan_upload_hours`) will **never delete it** — a storage-exhaustion / cleanup-bypass vector.
- Combined with `SEC-02`, keys are not secret.

**Fix**

- Pass `uploadedById` (the acting user) and add `uploadedById: userId` to the `where`.
- For admin/system attaches, allow an explicit `allowAnyUser` flag with audit logging.
- Only attach rows whose `attachedType`/`attachedId` match the new owner.

**Verify**

- User B cannot attach user A’s key; the row stays `PENDING` and is cleaned up.

---

### SEC-14 — State-changing JSON APIs do not verify `Origin`/`Sec-Fetch-Site`

**Severity:** Medium (defence in depth)
**Location:** all `POST`/`PATCH`/`DELETE` route handlers (representative: `src/app/api/listings/route.ts`, `src/app/api/proposals/route.ts`, `src/app/api/reports/route.ts`)

**Evidence**

Handlers rely on `auth()` (cookie) and parse `request.json()`; none check `Origin`, `Referer`, or `Sec-Fetch-Site`.

**Impact**

NextAuth session cookies are `SameSite=Lax` by default, which blocks most cross-site `POST`s. But:

- `SameSite=Lax` still allows top-level `GET` navigations, and any future cookie config change would open CSRF.
- Some browsers/proxies and older clients do not enforce SameSite reliably.
- JSON parsing does not require `Content-Type: application/json`, so a `text/plain` form can reach the handler.

**Fix**

- Add a shared helper used by every mutating handler:
  ```ts
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && new URL(origin).host !== host) return 403;
  if (request.headers.get("sec-fetch-site") === "cross-site") return 403;
  ```
- Require `Content-Type: application/json` for JSON bodies.
- Alternatively, adopt a double-submit CSRF token for state-changing endpoints.

**Verify**

- Cross-origin `fetch` without a token returns `403`; same-origin works.
- `text/plain` body returns `415`.

---

### SEC-15 — Upload `kind` is not enforced; MIME is trusted

**Severity:** Medium
**Location:** `src/app/api/uploads/route.ts:48-86`

**Evidence**

```ts
const kindRaw = form.get("kind");
const kind = typeof kindRaw === "string" && KINDS.has(kindRaw) ? kindRaw : "upload";
```

`kind` only influences the storage path/label; there is no per-kind authorization (e.g. only admins can upload `gallery`/`blog-*`). Validation is `file.type.startsWith("image/")` before server-side re-encode.

**Impact**

- Any signed-in user can upload files tagged `blog-cover`, `gallery`, or `blog-inline`, consuming storage/quota and potentially polluting admin media libraries.
- MIME type is client-controlled; `image/svg+xml` passes the check. If any path ever serves the original (or an SVG is rendered inline), script execution is possible. Re-encoding to WebP mitigates this today, but the invariant is implicit.

**Fix**

- Authorize `kind`:
  - `listing`/`upload`: any signed-in user.
  - `blog-cover`/`blog-inline`: users with `blog.create` (or admin).
  - `gallery`: admin with `gallery.manage`.
- Verify **magic bytes** (`sharp` metadata) before processing; reject SVG explicitly.
- Enforce per-user storage quotas from `getUploadLimits()`.
- Serve uploads with `Content-Disposition: attachment` or from a separate domain; never `image/svg+xml` inline.

**Verify**

- A plain user uploading `kind=gallery` gets `403`.
- A `.svg` upload is rejected.
- Quota is enforced.

---

### SEC-16 — Modals lack dialog semantics, focus trap, and scroll lock

**Severity:** Medium (accessibility / UX)
**Location (representative):**

- `src/app/(shop)/listing/[id]/_components/ReportModal.tsx:34`
- `src/app/(shop)/listing/[id]/_components/ProposalModal.tsx:172`
- `src/components/auth/TotpConfirmModal.tsx:45`
- `src/components/listings/RevertSoldModal.tsx:46`
- `src/components/proposals/AcceptProposalModal.tsx:30`
- `src/components/proposals/DeclineProposalModal.tsx:29`
- `src/app/admin/users/_components/UserActionsModal.tsx:122`

**Evidence**

Only two modals use `role="dialog"` / `aria-modal="true"` (`ListingGallery.tsx:230`, `SettingsSections.tsx:1093`). The rest are plain `<div className="fixed inset-0 z-50 ...">` with no `role`, no labelled title association, no focus trap, no `Escape` handler, and no body scroll lock.

**Impact**

- Screen-reader users are not told a dialog opened; focus stays behind it.
- Keyboard users can tab into the page behind the modal.
- On mobile, background content scrolls under the modal.
- `Escape` does not close, which users expect.

**Fix**

- Create a shared `<Modal>` primitive:
  - `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing at the title.
  - Focus trap (first focusable element on open; cycle Tab; restore focus on close).
  - `Escape` closes (unless a mutation is pending).
  - `document.body.style.overflow = "hidden"` while open, restored on unmount.
  - Backdrop click closes with confirmation only if no unsaved input.
- Or adopt a headless library (Radix Dialog / Headless UI) and wrap existing content.

**Verify**

- Axe/Lighthouse a11y score passes for dialogs.
- Tab never leaves the modal; `Escape` closes; background does not scroll.

---

### SEC-17 — Missing `alt` text and unsafe `target="_blank"`

**Severity:** Medium (a11y / minor security)
**Location:**

- Missing `alt`: `src/app/admin/blog/_components/AdminBlog.tsx:223`, `src/app/admin/blog/_components/BlogEditor.tsx:406`, `src/app/(shop)/user/[id]/_components/PublicProfileClient.tsx:93`, and others.
- `target="_blank"` without `rel`: `src/app/admin/listings/_components/AdminListings.tsx:313`, `src/app/admin/blog/_components/AdminBlog.tsx:276`, `src/app/admin/review/_components/ReviewCard.tsx:35`, `src/app/admin/users/_components/AdminUsers.tsx:319`, `src/app/admin/users/_components/UserActionsModal.tsx:184`, `src/app/admin/reports/_components/ReportCard.tsx:64,119`, `src/components/site/SiteFooter.tsx:150,235`.

**Impact**

- Screen readers announce the filename or nothing; poor accessibility and SEO.
- `target="_blank"` without `rel="noopener noreferrer"` lets the opened page access `window.opener` (reverse tabnabbing) in older browsers and leaks the referrer.

**Fix**

- Add meaningful `alt` (or `alt=""` for decorative images) to every `<img>`.
- Add `rel="noopener noreferrer"` to every `target="_blank"` link.
- Consider a lint rule (`jsx-a11y/alt-text`, `react/jsx-no-target-blank`).

**Verify**

- `grep -rn '<img' src | grep -v 'alt='` returns nothing.
- `grep -rn 'target="_blank"' src | grep -v 'rel='` returns nothing.

---

### SEC-18 — `npm run lint` fails on the design mock directory

**Severity:** Medium (developer experience / gate)
**Location:** `eslint.config.mjs`, `!-template/`

**Evidence**

`npx eslint src` is clean. `npm run lint` (which runs `eslint` over the repo) reports **66 errors / 18 warnings**, all under `!-template/`. The ignore list covers `.next`, `out`, `build`, `next-env.d.ts` but **not** `!-template`.

**Impact**

- Lint cannot be used as a CI gate; real issues in `src` are buried.
- Contributors get a noisy failure on every run.

**Fix**

```js
globalIgnores([
  ".next/**", "out/**", "build/**", "next-env.d.ts",
  "!-template/**",
]),
```

Optionally add `"lint": "eslint src"` to scope the script to application code, plus a separate `lint:all` for the mock.

**Verify**

- `npm run lint` exits `0` with no warnings/errors.

---

### SEC-27 — No TOTP backup codes and no self-service disable in the profile

**Severity:** Medium (account recovery / security UX)
**Location:** `src/lib/totp.ts` (no backup-code functions), `src/app/api/auth/totp/**` (setup/verify/challenge/status only), `src/app/(shop)/profile/_components/SettingsSections.tsx` (no 2FA management card)

**Evidence**

`/totp-setup` exists and works, but there is:

- **no backup / recovery code** generation, storage, or verification,
- **no endpoint** to disable TOTP,
- **no profile UI** to view status, regenerate codes, or turn 2FA off.

A user who loses their authenticator device is locked out of step-up actions (and, when TOTP is required for users, out of account pages) with no recovery path.

**Impact**

- Permanent account lockout after device loss → support burden and data loss risk.
- No safe way for a user to stop using 2FA.
- Admins are correctly forced to keep TOTP, but there is no way to regenerate their recovery material.

**Fix**

1. **Backup codes**
   - On successful setup, generate 10 one-time codes (`crypto.randomBytes`), show once, allow download/copy.
   - Store only a hash (bcrypt/argon2) in a new `TotpBackupCode` table (or JSON column with per-code hash + `usedAt`).
   - `POST /api/auth/totp/backup-codes/regenerate` invalidates old codes and issues new ones (requires fresh TOTP window).
   - `POST /api/auth/totp/challenge` accepts either a TOTP code or an unused backup code; mark it used atomically.
2. **Disable 2FA**
   - `POST /api/auth/totp/disable` requires a fresh TOTP **or** an unused backup code.
   - Clear `totpSecret`, `totpEnabled`, `totpVerifiedAt`, and all backup codes.
   - Audit-log `totp.disable`.
   - **Admins/Super Admins:** server returns `403 admin_totp_required`; the profile card shows the Disable button **disabled** with an explanatory message. Backup-code regeneration remains allowed.
3. **Profile UI**
   - A “Two-step verification” card in `SettingsSections`: status, “Regenerate backup codes”, “Disable” (hidden/disabled for admins), and last-used info.
   - Require re-authentication (fresh TOTP) before any change.

**Verify**

- Losing the authenticator still allows login/step-up with an unused backup code.
- A used backup code cannot be reused.
- A normal user can disable; an admin gets `403`.
- Audit log records enable/disable/regenerate.

---

## 7. Low / informational findings

### SEC-19 — Buttons without `type` and index keys in mutable lists

**Severity:** Low
**Location:** 134 `<button>` occurrences without `type=`; `key={i}` in editable lists (e.g. `MeetupPointsEditor.tsx:86`, `DonationMethodsEditor.tsx:64`, `AdminGallery.tsx:260`, `AdminBlog.tsx:186`).

**Impact**

- A `<button>` inside a `<form>` defaults to `type="submit"`, causing accidental submits (e.g. deleting a row also submits the form).
- `key={i}` in reorderable/editable lists causes React state to attach to the wrong row after insert/delete (input values jump).

**Fix**

- Default to `type="button"` for every non-submit button; keep `type="submit"` explicit.
- Use stable IDs for keys (`key={row.id}`), especially in editors.

**Verify**

- `grep -rn '<button' src | grep -v 'type='` returns nothing (or only intentional cases).
- Reordering/deleting rows keeps inputs aligned.

---

### SEC-20 — Non-Drive images rendered as raw `<img>`

**Severity:** Low
**Location:** `src/components/OptimizedImage.tsx:42-49`

**Evidence**

Non-`drive.google.com` URLs bypass `next/image` and use `<img loading="lazy">`.

**Impact**

- No responsive `srcset`/AVIF/WebP; larger payloads on mobile.
- Any external host is rendered verbatim (combined with `SEC-02`).
- No `onError` fallback, so a broken URL shows a broken-image icon.

**Fix**

- Restrict allowed external hosts to configured storage base URLs, or proxy through a `/api/media` optimiser.
- Add `onError` fallback to the module cover.
- Keep `sizes` and `decoding="async"`.

**Verify**

- Listing cards use optimised images for storage hosts.
- Broken URLs fall back to the generated cover.

---

### SEC-21 — Experimental cache flags

**Severity:** Low
**Location:** `next.config.ts:45-46`

**Evidence**

```ts
cacheComponents: true,
partialPrefetching: true,
```

**Impact**

- Experimental features can change behaviour across Next.js minor releases; `partialPrefetching` is not yet broadly stabilised. Caching bugs can serve stale or personalised content if tags are missed.

**Fix**

- Document the exact Next version in `package.json` (pinned) and review release notes on upgrade.
- Add cache tests: after each mutation, assert public tags are expired (`revalidatePublic` callers).
- Consider disabling `partialPrefetching` if not required.

**Verify**

- Upgrade dry-run in a preview deployment; verify `docs/cache.md` scenarios.

---

### SEC-22 — Missing explicit delete policy on `reservedProposalId`; restrictive user relations

**Severity:** Low (data integrity)
**Location:** `prisma/schema.prisma:362-363, 455-460`

**Evidence**

```prisma
reservedProposalId String? @unique
reservedProposal Proposal? @relation("ReservedProposal", fields: [reservedProposalId], references: [id])
```

Default referential action for an optional relation is `SetNull`; deleting a `Proposal` nulls the listing pointer. Deleting a `Listing` cascades `Proposal`s (good), but `Listing.seller` and `Proposal.buyer` have no `onDelete` policy, so user deletion is blocked once any listing/proposal exists.

**Impact**

- Account deletion / GDPR erasure has no supported path.
- Implicit `SetNull` may surprise maintainers; reservation state can be silently cleared.
- Orphaned `Notification`/`Report` rows may block or complicate deletion.

**Fix**

- Make delete policy explicit for every relation (`Cascade`, `SetNull`, `Restrict`) with a comment.
- Implement account deletion as an anonymisation transaction (null PII, keep listings with a “deleted user” marker) rather than hard delete.
- Add a scheduled job/test for referential integrity.

**Verify**

- Account deletion completes without FK errors and leaves no PII.
- Deleting a proposal clears `reservedProposalId` deterministically.

---

### SEC-23 — Secrets in URLs can leak to logs/referrers

**Severity:** Low
**Location:** `src/app/api/telegram/webhook/route.ts:51`, `src/app/api/mcp/route.ts:8-9`

**Impact**

- CDN/proxy access logs, APM traces, and browser history retain the secret/key.
- `Referer` on outbound links from an MCP/telegram URL could leak it.

**Fix**

- Remove query-string secrets for Telegram (`SEC-01`); for MCP, **keep `?key=`** but redact it in logs and add expiry/rotation (`SEC-03`).
- Add log redaction for `key`, `secret`, `token`, `authorization`.

**Verify**

- Access logs show `[REDACTED]` for those params.

---

### SEC-24 — Empty `ENCRYPTION_KEY` by default

**Severity:** Low (operational)
**Location:** `.env.example`, `src/lib/encryption.ts`, `src/lib/totp.ts`

**Evidence**

`.env.example` deliberately sets `ENCRYPTION_KEY=""` with a comment that it must be set before TOTP/settings secrets work.

**Impact**

- A deploy that forgets to set it will return `500` on TOTP setup and on reading/writing encrypted Site Settings secrets — a confusing first-run failure rather than a clear startup check.

**Fix**

- Add a startup validation (instrumentation hook or `src/lib/env.ts`) that fails fast with a clear message when `ENCRYPTION_KEY` is missing/invalid in production.
- Add it to the deployment checklist and Vercel environment setup docs.

**Verify**

- Production boot without the key prints a single actionable error and exits/health-check fails.

---

### SEC-25 — Case-duplicated `Providers.tsx`

**Severity:** Low (repo hygiene)
**Location:** `src/components/Providers.tsx` + `src/components/providers.tsx`

**Evidence**

Both paths resolve to the **same inode** on the current macOS case-insensitive filesystem; `git ls-files` tracks only `providers.tsx`.

**Impact**

- On a case-sensitive Linux CI/deploy, only `providers.tsx` exists; imports using `Providers` would fail if any exist. Today imports use `@/components/providers` (lowercase), so it works — but the duplicate is a trap.

**Fix**

- Remove the duplicate entry (it is the same file; ensure only the lowercase tracked name remains) and standardise imports.
- Optionally add a lint rule / `fs` check in CI for case-collisions.

**Verify**

- `git ls-files | grep -i providers` shows exactly one file.

---

### SEC-26 — No global middleware; protection is per-route

**Severity:** Info
**Location:** repository root (no `middleware.ts` / `proxy.ts`)

**Impact**

- Every new route must remember `auth()` / `adminSession()`. One forgotten guard exposes data or mutations. The current code is consistent, but the model is fragile at scale.

**Fix (optional)**

- Add a `middleware.ts` that:
  - redirects unauthenticated users away from `/(shop)/profile|settings|my-listings|proposals|post|notifications`,
  - sets security headers (see `SEC-04`),
  - enforces `Origin` checks for `/api/**` mutations.
- Keep the per-route guards as defence in depth; middleware is not a substitute for server-side authorization.

**Verify**

- A new route without a guard is caught by a test/checklist.

---

## 8. UI / UX / accessibility review

Beyond `SEC-16`/`SEC-17`/`SEC-19`:

| Area | Observation | Recommendation |
|---|---|---|
| Loading states | Skeletons exist for admin lists, profile, gallery, blog. | Add skeletons for listing detail, proposals inbox, and settings on slow networks. |
| Error states | Route handlers return Bangla+English messages; some UI surfaces show raw `error.message`. | Centralise an error boundary and map known codes to friendly copy. |
| Empty states | Many lists have “no results” copy. | Verify every list (favorites, proposals, notifications, reports) has one. |
| Forms | 134 buttons without `type`; inline validation inconsistent. | Shared `Form` + `Field` primitives with `aria-invalid`/`aria-describedby`. |
| Focus | Modals (above), drawers (`MobileDrawer`), and menus (`ProfileMenu`) need focus return. | Add focus management to all overlays. |
| Language | Bangla/English toggles are pervasive; some error strings are only English (e.g. API validation). | Pass both languages through `useT2` / server messages. |
| Images | Some `<img>` lack `alt`; no `onError` fallback. | See `SEC-17`, `SEC-20`. |
| Color contrast | Not programmatically audited. | Run Lighthouse/axe; check `text-ink` on `bg-surface2` and badge colors. |
| Touch targets | Many icon buttons are `h-8 w-8`/`h-9 w-9`. | Ensure ≥44×44 CSS px on mobile (or adequate spacing). |
| Reduced motion | Animations/skeletons do not check `prefers-reduced-motion`. | Add a global media query. |
| SEO | `robots.ts`/`sitemap.ts` exist; metadata is static in root layout. | Verify canonical/OG per listing/blog and noindex for admin. |

---

## 9. Data model & integrity notes

1. **Cascade coverage is partial.** `ListingImage`, `Proposal`, `ListingBlock`, `Favorite` cascade from `Listing`; `Session`/`Account` cascade from `User`. `Listing.seller`, `Proposal.buyer`, `Report.reporter` are restrictive. This is safe but blocks erasure (`SEC-22`).
2. **`offerPrice Int`** is 32-bit; cap it (`SEC-12`).
3. **`Listing.reservedProposalId`** is unique and relation-backed; ensure a proposal cannot be reserved on two listings (the unique constraint already enforces one listing per proposal — good).
4. **JSON columns** (`bundleItems`, `flagReasons`, audit `details`, settings `value`) are written with loose types in several places (`SEC-07`). Validate shapes.
5. **Indexes** cover the main feed and proposal queries (`status+createdAt`, `module+status+createdAt`, `listingId+status`, `buyerId+status`). Consider an index for `StoredFile(status, createdAt)` used by orphan cleanup.
6. **Soft-delete vs hard-delete**: listings are hard-deleted from admin while reports/audit remain; ensure audit rows do not reference deleted entities in a way that breaks the admin UI.

---

## 10. Configuration & deployment review

| Item | Status | Note |
|---|---|---|
| `next.config.ts` headers | ❌ | `SEC-04`. |
| `images.remotePatterns` | ✅ | Only `drive.google.com/thumbnail`; storage hosts are plain `<img>` (by design). |
| `redirects` for favicon | ✅ | Works, but two chained 307s per icon request; acceptable. |
| `cacheComponents` | ⚠️ | Experimental (`SEC-21`). |
| `partialPrefetching` | ⚠️ | Experimental. |
| `vercel.json` crons | ✅ | Two crons; verify `CRON_SECRET` is set and `Authorization` is enforced. |
| `CRON_SECRET` | ✅ | Documented in `.env.example`; routes check Bearer. |
| `.env.example` | ⚠️ | `ENCRYPTION_KEY` empty by design (`SEC-24`). |
| Prisma `DIRECT_URL` | ✅ | Used by migrations only. |
| `postinstall: prisma generate` | ✅ | Good for Vercel. |
| `npm run lint` | ❌ | `SEC-18`. |
| `npm run typecheck` | ❌ | `SEC-07`. |
| Tests / CI | ❌ | `SEC-08`. |
| Health endpoint | ⚠️ | No `/api/health`; add one for uptime checks (DB + storage + encryption key). |
| Backups | ⚠️ | Not verifiable from repo; confirm Neon PITR and storage versioning. |
| Logging | ⚠️ | `console.error` only; add structured logs and redaction (`SEC-23`). |

---

## 11. Positive findings (what is already good)

- **Centralised admin guard** (`src/lib/admin-guard.ts`) with role, dynamic permissions, mandatory TOTP setup, and a separate step-up gate — consistently applied across admin routes.
- **Secrets encrypted at rest** (AES-256-GCM) and masked in admin responses; env wins over DB.
- **TOTP implementation** uses `otpauth`, a proper window check, and a 15-minute step-up.
- **MCP keys** stored as hash + encrypted copy, shown once, with scoped permissions.
- **Uploads re-encoded server-side** (Sharp → WebP) with configurable dimension/size caps and PENDING→ATTACHED lifecycle.
- **Cron endpoints** use a shared Bearer secret and are idempotent by design (image cleanup keeps rows on failure).
- **Public caching** is tag-based and invalidated on mutation, with graceful failure.
- **Prisma client** is pooled/lazy and documented.
- **Comments** explain security decisions and edge cases — rare and valuable.
- **Bilingual UX** is consistently implemented.

---

## 12. Phased remediation plan

> **Rule:** Do not deploy to production until Phase 0 and Phase 1 are complete. Each phase is independently shippable and testable.

### Phase 0 — Stop the bleeding (same day, ~2–4 hours)

| # | Action | Files | Exit criteria |
|---|---|---|---|
| 0.1 | Fail closed on Telegram webhook; require header-only secret | `src/app/api/telegram/webhook/route.ts` | No-secret POST returns `401/503`; query secret rejected. |
| 0.2 | Reject client `storageKey`/`providerId`; resolve from owned `StoredFile` | `src/app/api/listings/route.ts`, `resubmit/route.ts`, `src/lib/storage.ts` | Cross-tenant attach returns `400`. |
| 0.3 | Validate image URLs (https + allow-list) or remove external URL support | same | `javascript:`/`data:`/random host rejected. |
| 0.4 | Add `uploadedById` guard to `markStoredFilesAttached` | `src/lib/storage.ts` | User B cannot attach A’s key. |
| 0.5 | Hotfix: add TOTP gate to admin phone `PATCH` | `src/app/api/admin/users/[id]/phone/route.ts` | 403 without window. |
| 0.6 | Fix all 6 TypeScript errors | 5 files | `npm run typecheck` = 0. |
| 0.7 | Ignore `!-template/` in ESLint | `eslint.config.mjs` | `npm run lint` = 0. |

**Deployment:** ship as a single security patch release; announce a brief maintenance window if storage ownership changes require a data backfill.

### Phase 1 — Production hardening (week 1)

| # | Action | Notes |
|---|---|---|
| 1.1 | Add security headers + CSP (report-only first) | `next.config.ts`; verify Firebase/Google/Tiptap sources. |
| 1.2 | Harden rate limiter: trusted IP, fail-closed for sensitive buckets, atomic increments | `src/lib/rate-limit.ts`; add tests. |
| 1.3 | Replace first-user Super Admin inference with a seed/unique guard | `src/auth.ts`, `prisma/seed.ts`. |
| 1.4 | Remove MCP `?key=` support; add key expiry/rotation | `src/app/api/mcp/route.ts`, `src/lib/mcp-keys.ts`. |
| 1.5 | Add `Origin`/`Sec-Fetch-Site` + content-type checks to mutations | shared `src/lib/api-guard.ts`. |
| 1.6 | Add `offerPrice` bounds + DB check constraint | `src/app/api/proposals/route.ts`, migration. |
| 1.7 | Add `sendProposal` seller/module checks | `src/lib/proposals.ts`. |
| 1.8 | Add `/api/health` | DB `SELECT 1`, storage configured, encryption key valid. |

**Exit criteria:** all High findings closed; staging soak test for 48h.

### Phase 2 — Accessibility & UX (week 2–3)

| # | Action |
|---|---|
| 2.1 | Build a shared `<Modal>` (focus trap, Escape, scroll lock, ARIA) and migrate all 7 modals. |
| 2.2 | Add `alt` to every `<img>`; `rel="noopener noreferrer"` to every `target="_blank"`. |
| 2.3 | Add `type="button"` default; stable keys in editable lists. |
| 2.4 | Add `onError` fallbacks to images; audit touch targets and contrast. |
| 2.5 | Add skeletons/empty/error states for remaining lists. |
| 2.6 | Add `prefers-reduced-motion` handling. |
| 2.7 | **TOTP backup codes** — generate 10 one-time hashed codes, show once, regenerate; accept in challenge/step-up. |
| 2.8 | **Profile 2FA management** — disable (normal users) with fresh TOTP; admins see a disabled button and explanation; audit-log all changes. |

**Exit criteria:** axe/Lighthouse a11y ≥ 95 on home, listing, profile, admin; keyboard-only walkthrough passes.

### Phase 3 — Testing & CI (ongoing, start week 2)

| # | Action |
|---|---|
| 3.1 | GitHub Actions: `install → prisma generate → typecheck → lint → test → build`. |
| 3.2 | Unit tests: permits/proposals/limits/media/encryption/TOTP/rate-limit. |
| 3.3 | Integration tests: listing create→delete ownership, proposal lifecycle, admin guard matrix, Telegram auth. |
| 3.4 | Playwright smoke: login, post, propose, accept, admin review, TOTP. |
| 3.5 | Add `prebuild` = `typecheck && lint`. |

**Exit criteria:** CI is required on `main`; coverage target for `src/lib` ≥ 70%.

### Phase 4 — Deep verification & long-term (month 2)

| # | Action |
|---|---|
| 4.1 | External penetration test focused on authz, uploads, storage, MCP, webhooks. |
| 4.2 | Load test feed/proposals/admin lists; verify DB indexes. |
| 4.3 | Account deletion / anonymisation flow + GDPR checklist. |
| 4.4 | Structured logging + redaction + alerting (5xx, rate-limit spikes, webhook failures). |
| 4.5 | Backup/restore drill (Neon PITR + storage versioning). |
| 4.6 | Dependency policy: pin Next/Prisma, review experimental flags each upgrade. |
| 4.7 | Threat model refresh; document trust boundaries in `docs/security.md`. |

---

## 13. Production readiness checklist

Mark each item before go-live.

### Security

- [ ] `SEC-01` Telegram webhook fails closed; header-only secret.
- [ ] `SEC-02` Image provenance server-derived; cross-tenant deletion impossible.
- [ ] `SEC-03` MCP `?key=` retained; expiry/rotation/`lastUsedAt`/log redaction added.
- [ ] `SEC-27` Backup codes generated; profile disable for users; admins blocked with clear message.
- [ ] `SEC-04` CSP + security headers deployed (report-only → enforce).
- [ ] `SEC-05` Rate limiter uses trusted IP; sensitive buckets fail closed; atomic.
- [ ] `SEC-06` Super Admin assignment deterministic (seed/unique guard).
- [ ] `SEC-09` Report endpoint no longer an existence oracle.
- [ ] `SEC-10` TOTP step-up on all identity mutations.
- [ ] `SEC-11` Proposal checks seller/module state.
- [ ] `SEC-12` `offerPrice` bounded + DB constraint.
- [ ] `SEC-13` `markStoredFilesAttached` ownership-scoped.
- [ ] `SEC-14` Origin/content-type checks on mutations.
- [ ] `SEC-15` Upload `kind` authorized; magic-byte validation; SVG rejected.
- [ ] Secrets: `ENCRYPTION_KEY`, `CRON_SECRET`, `NEXTAUTH_SECRET`, Google OAuth, storage keys set in production; none in git.
- [ ] Google OAuth redirect URIs restricted to production domain.
- [ ] Telegram webhook secret set; bot admin chat restricted.
- [ ] Storage bucket policy: private by default; no public write.
- [ ] Admin accounts: TOTP enabled; at least two Super Admins; recovery codes stored offline.

### Build & operations

- [ ] `npm run typecheck` = 0.
- [ ] `npm run lint` = 0.
- [ ] `npm run build` succeeds.
- [ ] CI required on `main`; tests green.
- [ ] `/api/health` returns 200 and checks DB/storage/encryption.
- [ ] Vercel crons configured; `Authorization: Bearer $CRON_SECRET` verified.
- [ ] Error tracking (Sentry or equivalent) with PII redaction.
- [ ] Uptime monitoring on `/`, `/api/health`, `/api/mcp` (401 expected).
- [ ] Backups: Neon PITR enabled; storage versioning enabled; restore drill passed.
- [ ] Log retention and redaction for `key`, `secret`, `token`, `authorization`.

### UX & accessibility

- [ ] All modals: role, aria-modal, focus trap, Escape, scroll lock.
- [ ] All images have `alt`; all `target="_blank"` have `rel`.
- [ ] Keyboard-only walkthrough of login, post, propose, admin review.
- [ ] Contrast and touch targets pass on mobile.
- [ ] Reduced-motion respected.
- [ ] Error/empty/loading states for every list and form.

### Data

- [ ] Delete policies explicit for every relation.
- [ ] Account deletion/anonymisation implemented and tested.
- [ ] JSON columns validated (no `null` vs `JsonNull` ambiguity).
- [ ] `offerPrice` and price columns constrained.

---

## 14. Appendix

### A. Commands used

```bash
npx eslint src          # clean
npm run lint            # fails: 66 errors / 18 warnings, all !-template/
npm run typecheck       # fails: 6 errors
grep -rn "target=\"_blank\"" src | grep -v "rel="
grep -rn "<img" src | grep -v "alt="
grep -rn "<button" src | grep -v "type="
```

### B. TypeScript error list (verbatim)

```
src/app/api/admin/mcp-keys/[id]/route.ts(95,9): TS2322
src/app/api/listings/[id]/resubmit/route.ts(254,7): TS2322
src/app/api/listings/[id]/route.ts(51,13): TS2352
src/lib/listings.ts(697,7): TS2322
src/lib/totp.ts(190,7): TS2322
```

### C. Suggested shared helpers (to add)

```ts
// src/lib/request-guard.ts
export function assertSameOrigin(request: Request): Response | null {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return Response.json({ error: "Forbidden" }, { status: 403 });
      }
    } catch {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}

export function assertJson(request: Request): Response | null {
  const ct = request.headers.get("content-type") ?? "";
  if (!ct.toLowerCase().includes("application/json")) {
    return Response.json({ error: "Unsupported Media Type" }, { status: 415 });
  }
  return null;
}
```

```ts
// src/lib/timing-safe.ts
import { timingSafeEqual } from "node:crypto";
export function safeEqual(a: string, b: string): boolean {
  const A = Buffer.from(a);
  const B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
}
```

### D. Rate-limit atomic pattern (sketch)

```sql
-- One row per (bucket, subject, minute) counter; atomic upsert.
INSERT INTO "RateLimitCounter" ("id","bucket","subjectHash","windowStart","count")
VALUES (gen_random_uuid(), $1, $2, date_trunc('hour', now()), 1)
ON CONFLICT ("bucket","subjectHash","windowStart")
DO UPDATE SET "count" = "RateLimitCounter"."count" + 1
RETURNING "count";
```

### E. Files reviewed (high level)

- `src/auth.ts`, `src/lib/{admin-guard,permissions,roles,totp,encryption,rate-limit,db}.ts`
- `src/lib/{mcp-keys,mcp-scopes,mcp-server,mcp-tools-*}.ts`, `src/app/api/mcp/route.ts`
- `src/app/api/listings/**`, `src/lib/{listings,proposals,cleanup,storage,media}.ts`
- `src/app/api/{uploads,reports,profile,users,favorites,phone,notifications,push,cron,telegram}/**`
- `src/app/api/admin/**`, `src/app/api/admin/settings/**`
- `src/lib/{users,phone,site-settings,public-data,revalidate-public,notifications,push,sms,telegram}.ts`
- `src/app/(shop)/**`, `src/app/admin/**`, `src/components/**`
- `prisma/schema.prisma`, `next.config.ts`, `vercel.json`, `.env.example`, `package.json`, `eslint.config.mjs`

### F. Glossary

- **IDOR** — Insecure Direct Object Reference; accessing another user’s object by guessing/using its identifier.
- **TOTP step-up** — requiring a fresh 6-digit code before a sensitive action, independent of login.
- **Fail open / closed** — whether a failing security control allows or blocks the request.
- **CSP** — Content-Security-Policy; restricts which scripts/images/frames a page may load.
- **HSTS** — HTTP Strict Transport Security; forces HTTPS.

---

**End of report.**
No application code was modified. Awaiting approval to begin Phase 0.

---

## 15. Remediation status (14 December 2026)

All work below is committed (21 commits, none pushed). `npm run typecheck`,
`npm run lint`, and `npm run build` pass after every step.

| Finding | Status | Change |
|---|---|---|
| SEC-01 | ✅ Done | Telegram webhook fails closed without a secret; header-only, constant-time compare (`src/lib/timing-safe.ts`). |
| SEC-02 | ✅ Done | Listing images resolve from the seller's own `StoredFile`; client URL/provider/size ignored; Drive links strict. |
| SEC-03 | ✅ Done (feature kept) | `?key=` retained; `expiresAt`, rotate endpoint, `lastUsedAt`, no-referrer for `/api/mcp`, admin UI expiry + Rotate. |
| SEC-04 | ✅ Done | CSP (report-only) + `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS in `next.config.ts`. |
| SEC-05 | ✅ Done | Trusted client IP (cf / x-real-ip / rightmost XFF); `failClosed` on auth, upload, proposal, report, listing, donation buckets. |
| SEC-06 | ✅ Done | Atomic first-admin claim row + admin re-check in `src/auth.ts`. |
| SEC-07 | ✅ Done | Six TypeScript errors fixed (`Prisma.JsonNull`, typed MCP `data`, cast via `unknown`). |
| SEC-08 | ✅ Partial | CI added, stage-only (typecheck, lint, build). Automated tests still to add. |
| SEC-09 | ✅ Done | Reports limited to ACTIVE/RESERVED/SOLD listings; hidden/review answer the same 404. |
| SEC-10 | ✅ Done | Admin phone `PATCH` now requires the TOTP window. |
| SEC-11 | ✅ Done | `sendProposal` blocks suspended sellers and disabled modules. |
| SEC-12 | ✅ Done | Whole-number offer, capped at 10× listing price and ৳1 crore. |
| SEC-13 | ✅ Done | `markStoredFilesAttached` scoped by `uploadedById`; listing create passes the seller. |
| SEC-14 | ✅ Done | Shared same-origin + JSON content-type guard on 21 public mutation routes. |
| SEC-15 | ✅ Partial | Telegram settings validated client + server side. Upload `kind` authorization + magic-byte check still to add. |
| SEC-16 | ✅ Done | Dialog role/aria-modal, focus trap, Escape and scroll lock (shared `Modal`/`Sheet` + standalone modals). |
| SEC-17 | ✅ Done | `rel="noopener noreferrer"` on external admin links; verified every `<img>` already has `alt`. |
| SEC-18 | ✅ Done | `!-template/**` ignored; `npm run lint` exits 0. |
| SEC-19 | ✅ Verified N/A | Every `<button>` already sets `type`; editable lists use controlled inputs, so index keys are safe. |
| SEC-20 | ✅ Done | `OptimizedImage` `onError` fallback. |
| SEC-21 | ⏭ Info | Experimental cache flags left pinned; add a cache regression test later. |
| SEC-22 | ⏭ Info | Delete policies remain implicit; account deletion/anonymisation still to design. |
| SEC-23 | ✅ Partial | MCP responses send no-referrer; Telegram secret removed from the URL. Central log redaction still to add. |
| SEC-24 | ✅ Done | `src/instrumentation.ts` startup check for ENCRYPTION_KEY / NEXTAUTH_SECRET / DATABASE_URL / CRON_SECRET. |
| SEC-25 | ✅ Verified N/A | `Providers.tsx` / `providers.tsx` are one inode; git tracks only the lowercase name. |
| SEC-26 | ⏭ Optional | No middleware by design; per-route guards stay. The security headers cover the global case. |
| SEC-27 | ✅ Done | Backup codes (scrypt-hashed, one-time) + self-service disable; admins blocked server-side and in the UI. |

### Required before deploy

1. **Apply the schema** (two new/changed models: `McpApiKey.expiresAt`, `TotpBackupCode`): run `npx prisma db push` (or a migration) on the database.
2. Confirm CI is enabled on the `stage` branch and branch protection blocks `dev`/`main` until it is green.
3. Optional but recommended: switch the CSP from report-only to enforcing once the report shows no legitimate violations.

**End of remediation addendum.**

---

## 16. Remediation round 2 (14 December 2026)

| Finding | Status | Change |
|---|---|---|
| SEC-08 | ✅ Done | `src/lib/__tests__/*.test.ts` via the Node built-in runner (`npm test`), 46 tests, all passing. CI runs `npm test` between lint and build, still stage-only. |
| SEC-15 | ✅ Done | Upload `kind` authorization (blog/gallery admin-only) + magic-byte sniff and raster-format allowlist (SVG rejected) in `image-optimise.ts` and the upload route. |
| SEC-22 | ✅ Covered | The profile `DELETE /api/profile` already performs a full transactional delete (reports, notifications, proposals, listings and the user; donations/audit/settings/MCP keys keep rows with a null reference). No further code change; policies are documented in the handler. |
| SEC-23 | ✅ Done | `src/lib/log-redact.ts` (`redactUrl`, `redactSecrets`) plus `Cache-Control: no-store` on `/api/mcp` so a keyed URL is never cached. |

`npm test` (46/46), `npm run typecheck`, `npm run lint`, and `npm run build` all pass.

**End of round-2 addendum.**

---

## 17. Remediation round 3 (14 December 2026)

| Finding | Status | Change |
|---|---|---|
| SEC-21 | ✅ Done | `src/lib/__tests__/cache-revalidation.test.ts` mocks `next/cache` and asserts every mutation helper expires the exact public tags with `{ expire: 0 }`, plus that a throwing `revalidateTag` is swallowed. Runs in `npm test`, so it runs in CI. |
| SEC-26 | ✅ Done | `src/proxy.ts` (Next 16's renamed middleware, `ƒ Proxy (Middleware)` in the build) enforces the same-origin rule for API mutations as one choke point and sets `X-Content-Type-Options: nosniff`. Edge-safe; non-browser callers pass through. |

### Database

`npx prisma db push` has been run against the development database: the
`TotpBackupCode` table and the `McpApiKey.expiresAt` column are present
(verified with a live Prisma count/select). **Production still needs the
same push** (`npx prisma db push`, or a checked-in migration) before the
TOTP backup-code and MCP-expiry features work there.

**End of round-3 addendum.**
