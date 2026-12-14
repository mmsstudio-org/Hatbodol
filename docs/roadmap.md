# HatBodol Roadmap (Draft, approval pending)

User asked for a phase-by-phase plan on 9 Dec 2026. Nothing in this doc is
built yet. Work starts only after the user approves the phases below.

## User decisions (9 Dec 2026, after the draft)

- Phone number: users can add a phone number. Verification is an admin
  panel toggle (Site Setting `phone_verification_required`, default
  OFF). Toggle OFF: phone works without verification. Toggle ON: phone
  must be verified. Phone numbers are unique: one phone binds to one
  account. If someone uses another person's number, a report option
  exists (Report reason `phone_misuse`); from Admin Panel the admin can
  unbind the number ("Remove phone number"). SMS OTP comes later when
  an SMS provider is configured; until then an admin marks a phone
  verified manually.
- NO 18+ requirement anywhere. A 17-year-old college student can buy
  a book. The `isAdultDeclared` field exists in the schema but no code
  enforces any age gate.
- Every future module is a separate section with its own route, the
  same way listings hold old books.
- Post offices: NOT used, never coming back as a level. Post-office
  data STAYS in the seed dataset file (user decision); it is simply
  never seeded and never shown.
- 7th module flag: mess-leaving bundle ("মেস ছাড়ছি").
- Homepage columns: NOT 4. Smart decision: mobile 2 columns, desktop
  3 columns, 6 items per section (2 rows), responsive, minimal.
- Privacy Policy and Terms pages must be beautiful and professional.
- The user approves once; Muse then works phase by phase without
  asking permission, pushes everything when done, and fixes later
  if problems appear. Onboarding polish is pending the user's
  screenshot.

## Current state (9 Dec 2026)

- 30 screens exist (18 user + 12 admin). DB-backed so far: login,
  onboarding, home nav session, Admin Areas, MCP Keys. Everything else is
  static or mock data.
- Module flags already seeded: books (locked ON), new_books, mess_seats,
  household_items, giveaway, book_swap (all OFF). Missing flag: mess-leaving
  bundle (to be added as 7th flag).
- No public user profile page, no 404 page, no offline page, no Site
  Settings page, no Blog pages yet.

## Phase 1: Foundation fixes — DONE (9 Dec 2026, pushed to muse)

1. Seed: every address node defaults to INACTIVE (isEnabled false).
   Admin activates areas manually where the service launches.
2. Seed dataset file: post-office data STAYS in the file (user
   decision, 9 Dec 2026). It is never seeded and never shown.
3. Module flag enforcement, one helper for the whole site: nav, home,
   post flow, search, API. Flag OFF means the module disappears from
   the entire website. Books stays locked ON. 7th flag:
   mess-leaving bundle. GET /api/modules is dynamic (searchParams)
   so flags never freeze at build time.
4. Header shows the logged-in user's Google profile photo (ProfileMenu
   and MobileDrawer avatar), not a generic icon.
5. Homepage minimal: mobile 2 columns, desktop 3 columns, 6 items
   per section (2 rows of 3).
6. Admin panel link highlighted in the header for Admin and Super Admin.
7. Audit log: pagination + Clean History button (7 / 15 / 30 / 60 days).
   GET /api/admin/audit (Admin+, kind/range filters), DELETE Super
   Admin only, writes one audit.clean entry.
8. Phone number: unique binding, admin verification toggle, report
   option for misuse (reason phone_misuse), admin unbind ("Remove phone
   number"). No 18+. SMS OTP later (Phase 6); admin marks verified
   manually meanwhile.
9. Alert and notice texts rewritten, Bangla first. (Light pass in
   Phase 1: phone/settings/audit copy; full polish in Phase 5.)

## Phase 2: Used books end-to-end (primary feature, DB-backed)

Pages: Listings feed, Listing detail (Active / Reserved / Sold),
Post flow (5 steps), My Listings, Proposals + reserve flow (72h),
Notifications, Profile, public user profile /user/[id] (new).

- Real DB data everywhere, filters, search, pagination.
- Post flow: image upload (R2 / Neon Object Storage) or Google Drive
  link, optional YouTube video.
- Book cover fallback: if the user uploads no photo (or the photo is
  bad), show a generated cover with the book title on it. An uploaded
  photo always wins over the generated cover.
- Public profile: anyone can see a user's posts; admin can deactivate
  any post from the Users list.

## Phase 3: Admin core (DB-backed)

Pages: Dashboard (real, accurate numbers), Review, Reports, Users,
Listings, Donations (bKash TrxID verify), Limits, Modules, Areas
(done), Audit (done in Phase 1), Site Settings (new, Basic + Technical),
MCP Keys (done).

- Dashboard shows real counts only, nothing invented.
- Users: search, open public profile, see that user's posts, deactivate
  any post, change role, suspend.
- Site Settings: titles, headlines, colours, logo and favicon upload
  (old file deleted on replace), SMTP, Telegram, storage, bKash,
  Purge Cache button. Super Admin only.

## Phase 4: Future modules (build fully, flag OFF) — DONE (9 Dec 2026, pushed to muse)

New Books, Mess Seats, Household Items, Mess-leaving Bundle, Giveaway
(free), Book Swap. Each gets list + detail pages reusing the post flow.

- All built and tested, but hidden everywhere until the flag turns ON.
- Data model decision: NO separate models. `Listing` gained a `module`
  enum (BOOKS / NEW_BOOKS / MESS_SEATS / HOUSEHOLD_ITEMS / MESS_LEAVING /
  GIVEAWAY / BOOK_SWAP, default BOOKS) plus `gender` (mess seats),
  `swapWanted` (book swap) and `bundleItems` Json (mess-leaving bundle).
  The existing Listing + Proposal + reserve flow is reused whole; the
  books flow is untouched (books feed defaults to module=books).
  `author` became nullable in the schema (non-book modules have none);
  books POST still requires it. Seed gained a "general" category for
  non-book listings. NewBook stays its own model (admin inventory).
- APIs: GET /api/listings?module= (flag OFF returns an empty feed;
  SELECTED_AREAS scope restricts to the module's picked areas),
  POST /api/listings with module validation, POST /api/proposals allows
  a 0 offer only on free (giveaway) listings, GET /api/new-books
  (flag-gated) + admin new-books CRUD, GET/POST
  /api/admin/modules/[key]/areas (per-module area scope picker).
- Pages: /mess-seats, /household, /mess-leaving, /giveaway, /book-swap
  (list + [id] detail, shared ModuleListClient / ModuleDetailClient,
  ModuleGate + nav gating, flags stay OFF). New Books public catalogue
  and admin inventory are DB-backed; the admin header switch toggles
  the real new_books flag. Post flow has a module picker (only ON
  modules) plus gender / wanted-book / bundle-items fields, giveaway
  forces price 0, mess-seat rent label.
- Posting gate: when mandatory phone verification is ON, every
  module requires a verified phone to post (server-enforced).
- Mess Seats: gender tag mandatory, exact address hidden until owner
  accepts, no-advance-payment notice shown. NO 18+ anywhere (the
  isAdultDeclared field stays unused, per user decision).
- Giveaway: its own section/route, free items and free books, price
  always 0. Book Swap: each listing shows the offered book AND the
  wanted book.
- Per-module area scope picker (deferred from Phase 3): DONE.
  ModuleAreaPicker in Admin > Modules when scope is SELECTED_AREAS.
- All six module flags stay OFF in the seed. Verified: tsc clean,
  lint clean, build passes (new routes dynamic, new pages present).

## Phase 5: Content and legal — DONE (9 Dec 2026, pushed to muse)

- Blog: BlogPost model (slug unique, titleBn/titleEn, excerpt, Tiptap
  JSON content, coverImageUrl, category/tags, status DRAFT/PUBLISHED,
  author relation, publishedAt) + User.blogPosts. Tiptap 3.35.2
  (react, starter-kit, extension-link, extension-image; tarball
  install, npm ECONNRESET in VM; package.json + lockfile updated so
  Mac `npm install` fetches it properly). Admin /admin/blog (list
  with Draft/Published filter + search + pagination, create/edit in
  the Tiptap editor, cover upload via POST /api/uploads or Drive
  link, explicit publish/unpublish only, delete audit-logged;
  APIs GET/POST /api/admin/blog, GET/PATCH/DELETE
  /api/admin/blog/[id]). Public /blog (paginated, search, category
  filter, flat title cover when no cover image) + /blog/[slug]
  (reading time, author, related posts). Only PUBLISHED posts are
  public; drafts 404 on the public API. Nav + footer link added.
- Privacy Policy and Terms rewritten in full professional Bangla
  (LegalArticle: multi-paragraph sections; Google login data, phone
  numbers, listings, proposals; no advance payment; face-to-face
  deals; user responsibilities; content rules; admin moderation;
  donations; liability limits; contact via Support page / in-app
  report). The invented support@hatbodol.app email was removed;
  no phone number or email is invented anywhere.
- Safety and Support polished, Bangla first: Safety has meetup
  rules, no-advance-payment rules, what never to share, warning
  signs, 999 emergency, how to report (from the listing; phone
  misuse reason); the fake report modal is gone. Support is now
  real: GET /api/support-info (monthly cost + verified total this
  month + bKash number from Site Settings, "not set yet" when
  empty) and POST /api/donations (TrxID + amount + sender number,
  PENDING until an admin verifies it); the fake meter numbers and
  fake TrxID rows are gone.
- Verified: tsc clean, lint clean, build passes (new routes
  dynamic, new pages present).

## Phase 6: Integrations and launch — DONE (9 Dec 2026, pushed to muse)

- Telegram bot: pending post notification to channel/group with
  Approve and Decline buttons, backend callback, message update.
  `src/lib/telegram.ts` (Bot API calls; silent no-op when no token
  is configured, so posting never breaks), webhook
  POST /api/telegram/webhook (approve -> ACTIVE, decline ->
  REJECTED, seller notified, audit-logged as
  `listing.telegram_approve` / `listing.telegram_decline`; verified
  with `telegram_webhook_secret` from Site Settings when set, via
  `?secret=` or the `X-Telegram-Bot-Api-Secret-Token` header).
  POST /api/listings notifies only REVIEW listings (trusted users
  go live at once and are never announced). The bot does not exist
  yet — exact setup steps in `docs/telegram.md`.
- Neon Object Storage configured in Site Settings (S3 compatible).
  Storage test added: POST /api/admin/settings/storage-test
  (Super Admin only) does a tiny put + delete and returns ok/error
  honestly; "Test storage connection" button in Site Settings >
  Technical. No provider is hardcoded: Neon Object Storage and
  Cloudflare R2 both work through the same settings.
- 404 page (`src/app/not-found.tsx`, professional Bangla, home +
  listings links) + offline page (`src/app/offline/page.tsx`,
  Bangla message + retry button). A service worker is out of
  scope — the offline page is reached from links/bookmarks when
  offline, not by interception.
- Vercel deploy check: `vercel.json` hourly expire-reservations
  cron is still valid; `docs/deploy.md` lists the exact env vars
  (DATABASE_URL, DIRECT_URL, NEXTAUTH_URL, NEXTAUTH_SECRET,
  GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, CRON_SECRET,
  ENCRYPTION_KEY — nothing else) plus deploy steps (push muse,
  merge to main, Vercel auto-deploys, postinstall runs prisma
  generate). Nothing was deployed from here.
- MCP tools extended with blog tools, same key auth as the
  location tools: `blog_post_list` (published/draft/all),
  `blog_post_create` (title, optional slug, Tiptap JSON content,
  DRAFT default), `blog_post_publish` (publish or unpublish by
  slug). Location tools untouched. Documented in `docs/mcp.md`.
  Blog posts created through MCP are authored by the first Super
  Admin, since an MCP key is not a user.

### What remains for the user

- Create the Telegram bot with @BotFather, paste the token + chat /
  channel IDs + webhook secret into Site Settings > Technical, and
  set the webhook (steps in `docs/telegram.md`).
- Configure storage keys in Site Settings > Technical and run the
  connection test there.
- On his Mac: `git pull origin muse`, `npm install`,
  `npx prisma db push`, `npm run db:seed`, `npm run dev`, then test
  login, posting, Telegram approve/decline, storage upload, and the
  MCP blog tools.
- Merge `muse` to `main` and deploy on Vercel (steps in
  `docs/deploy.md`).
- SMS OTP for phone verification is still unconfigured (no provider
  yet); an admin marks phones verified manually meanwhile.

## DB reset command (for the user, on his Mac)

```bash
npx prisma db push --force-reset
npm run db:seed
```

First command drops all tables and data and recreates the schema.
Second command seeds fresh data. After Phase 1, the seed creates all
areas as inactive.

## Open questions for the user

None open. All questions from the draft were answered on 9 Dec 2026
(see "User decisions" above). Remaining unknowns are implementation
details, not user decisions:
- SMS provider for phone OTP is not configured yet. When the
  verification toggle is ON and no SMS provider is set, an admin marks
  a phone verified manually from Admin > Users. SMS OTP is a Phase 6
  integration task.
