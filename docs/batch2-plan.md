# Batch 2 Plan (Draft, approval pending — 9 Dec 2026)

User's new tasks, identified and verified against the code before planning.
Nothing here is built yet. Work starts only after the user approves.

## What was verified in the code first

- Area bug CONFIRMED: `AdminAreas.tsx` line 200 blocks drill-down when
  `row.childrenCount === 0`, and line 344 disables the row button.
  An upazila with no areas can never be entered, so no area can be
  added under it. The create API itself is fine.
- TOTP/2FA: nothing exists yet. No library, no schema field, no UI.
- TanStack Query: not installed. Toastify: not installed.
- Toast today is an inline `<Toast>` div rendered at the bottom of
  pages, not a global toaster. That is why errors are not visible.
- Pagination exists in 16 list components. Missing in AdminModules
  and AdminLimits. Audit log pagination WAS built in Phase 1; the user
  doubts it, so Step 7 verifies it works instead of assuming.
- MCP keys: plain key shown once, never again (comment line 218).
  API is already Super Admin only (403). Blog publish via MCP
  (`blog_post_publish`) was built in Phase 6; Step 5 tests it.
- Site Settings today: 2 big sections (BASIC / TECHNICAL), save per
  section, no character limits shown anywhere, no section index.

## Step 1 — Area drill-down bug (quick win)

- Remove the `childrenCount === 0` guard on drill-down and the
  disabled state on the row button. Any row can be entered.
- Empty state inside an empty upazila: "এখনো কোনো এরিয়া নেই" with
  an Add Area button right there. The Add button in the header stays.
- No backend change (create API already allows a child under any
  parent). Parent OFF still hides the whole subtree in public pickers.
- Verify: fresh upazila with no areas → enter → add area → it appears
  in the onboarding cascade.

## Step 2 — 2FA / TOTP (foundation for Steps 3 and 5)

- Install `otpauth` + `qrcode`. Schema: `User.totpSecret` (encrypted
  with ENCRYPTION_KEY), `User.totpEnabled`, `User.totpVerifiedAt`.
- Admin panel toggle `two_factor_for_users` (default OFF): admin
  decides whether users get TOTP. For Admin / Super Admin it is
  always mandatory.
- After Google login, an admin without TOTP goes straight to the
  TOTP setup screen (QR + secret + verify code) and cannot enter the
  admin panel until setup is done. An admin with TOTP enters a code
  at login. Users see the same setup only when the toggle is ON.
- Sensitive-action window: a tiny `TwoFactorCheck` table stores the
  last successful TOTP check per user. A check is valid for 15
  minutes; inside the window no re-check is needed.
- APIs: `POST /api/auth/totp/setup`, `POST /api/auth/totp/verify`,
  `POST /api/auth/totp/challenge`, `GET /api/auth/totp/status`.

## Step 3 — Delete rules (needs Step 2)

- Location delete is Super Admin ONLY. Frontend hides the delete
  button for everyone else; backend `DELETE /api/admin/areas/[id]`
  returns 403 for non-Super Admin.
- Every delete action (location and all other deletes) requires the
  2FA window from Step 2. If the window expired, the API answers
  with `needTwoFactor: true` and the client shows the TOTP modal,
  then retries the delete automatically after a correct code.
- MCP `location_delete` stays key-gated (keys are Super Admin-only
  credentials); interactive 2FA cannot apply to a machine key.

## Step 4 — TanStack Query for API calls

- Install `@tanstack/react-query`. `QueryClientProvider` in
  providers with `staleTime` 60s, `gcTime` 5 min, retry 1.
- Replace client `fetch` calls with `useQuery` (modules, areas,
  audit, users, listings, and the rest), `useMutation` +
  `invalidateQueries` for writes. Every GET API benefits from the
  cache, so lists feel instant on revisit. Verify build after each
  batch of files.

## Step 5 — MCP keys viewable again + blog publish check

- Schema: `McpApiKey.keyCipher` (plain key encrypted with
  ENCRYPTION_KEY) next to the existing hash. Auth still uses the
  hash; reveal uses the cipher. Keys created before this change have
  no cipher and cannot be revealed (UI says so, rotate to reveal).
- API: `POST /api/admin/mcp-keys/[id]/reveal` — Super Admin only,
  requires the 2FA window from Step 2, audit-logged. UI gets a
  Reveal button per key plus copy.
- Create / list / reveal all stay Super Admin only (API 403 + UI
  hidden for others). Already true for create/list; extend to reveal.
- Test `blog_post_publish` through a real MCP key (MCP Inspector,
  local dev) and document the exact call in `docs/mcp.md`.

## Step 6 — Site Settings professional rework

- Sections, each a card: Site identity, Homepage, Colours, Logo /
  Favicon, Donations, Telegram, SMTP, Storage, Phone, 2FA.
- Layout: two columns (left-right) on desktop, stacked on mobile.
- Top: short sticky section index; clicking a section smooth-scrolls
  to it (`scroll-behavior: smooth`, `scroll-margin`).
- Every input shows its character limit, e.g. "১২/৪০", enforced with
  `maxLength`. Limits live in one central `SITE_SETTING_LIMITS` map,
  and the same map covers blog fields (title, excerpt, etc.).
- Save per section and Purge Cache stay as they are.

## Step 7 — Pagination sweep, Docs viewer, Toastify

- Verify the audit log pagination actually works end to end (the
  user doubts it); fix if it does not.
- Add the shared Pagination component to AdminModules, AdminLimits,
  MCP Keys list, and any other list found without it.
- Docs viewer: new admin-only page `/admin/docs` (Admin / Super
  Admin) that lists and renders `docs/*.md` server-side. No public
  route; nothing from docs is reachable without login.
- Toastify: install `react-toastify`, add `<ToastContainer
  position="top-left">` in the root layout, replace inline `<Toast>`
  usages with `toast.success` / `toast.error` calls so errors are
  clearly visible from the top-left. Delete the old Toast component
  once nothing uses it.
- Final verify: `tsc`, `lint`, `build`. Commit per step, push to
  `muse` when done.

## User refinements (9 Dec 2026, after the draft — approved to build)

- Add at ANY level, even with no children inside: new division, new
  district, new upazila, new area, new thana — the Add button must
  never be blocked by an empty parent. (Extends Step 1.)
- TOTP for users gets TWO toggles in the admin panel: one to enable
  TOTP for users at all, another for required vs optional. Admins
  stay always mandatory. (Refines Step 2.)
- Nav bar stays clean and minimal: Home, Books, Support, plus module
  entries only when their module is enabled. Safety moves OUT of the
  nav bar into the footer only.
- Home gets MORE sections. The books in the home header stay, but
  WITHOUT price, animated floating up and down smoothly (design only,
  not dynamic data). Below that, sections load data from the server;
  a section with no data shows a proper message ("currently no books"
  or matching words). Other modules get their own sections properly
  when enabled.
- MCP blog draft must work with rich text (`blog_post_create` with
  Tiptap JSON). Verify it end to end.
- Support page: responsive. On desktop the right side shows nice
  info graphics or text, good words and motivational things.
- REMOVE "This month: cost ৳1200, raised ৳0" entirely. No cost meter.
- Donations: NO payment verification flow at all. No "how it works",
  no "how verification works", no submit-for-verification. The page
  shows text decided from the admin panel (payment instructions) and
  the payment numbers (bKash / Nagad / whatever is supported) so the
  user pays easily and leaves. OPTIONAL: after paying, a donor may
  leave name (optional) and amount (optional); there is a public list
  of who gave how much. All optional.

## Step 8 — Home and Support rework (new, after Step 7)

- Nav: minimal (Home, Books, Support + enabled modules). Safety
  link moves to the footer only.
- Home hero: the existing header books stay, price removed, floating
  up-down smooth animation (CSS keyframes, staggered delays).
  Design only, no dynamic data in the hero.
- Home sections: more sections (categories, fresh books, each enabled
  module). Every section loads from the server (`getPublicListings`
  and per-module queries); empty section shows a proper
  "currently no books" style message.
- Support page: responsive rework, desktop right column with info
  graphics / motivational text. Donation area rebuilt per the rules
  above: admin-configured payment text (new Site Settings fields),
  payment numbers (bKash number exists, add Nagad number), optional
  donor form (name + amount, both optional), public donor list.
  Remove the monthly cost meter, the TrxID verification UI and the
  "how verification works" text. Admin Donations panel shows the
  donor list without verify actions.

## Order and dependencies

1 → 2 → 3 → 4 → 5 → 6 → 7 → 8. Steps 3 and 5 depend on Step 2 (the 2FA
window). Step 1 is independent and goes first as the quick win.

## Unchanged

Onboarding polish is still pending the user's screenshot.
