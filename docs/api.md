# HatBodol API Reference

This reference covers every HTTP route handler under `src/app/api/` and every MCP tool exposed by the MCP endpoint. Paths are relative to the site origin. Request and response bodies are JSON unless an endpoint is marked as multipart form data. Field lists below name the fields a handler reads or returns; nested card shapes that repeat across endpoints are defined once under Conventions.

## Conventions

### Authentication

- **Public** endpoints need no login.
- **Signed-in user** endpoints use the NextAuth (Auth.js) session cookie. There is no bearer token for the REST API. A missing session returns `401 { "error": "Unauthorized" }`.
- **Admin** in the tables below means the caller holds the permission for that admin section. Permissions come from the primary role (`USER`, `ADMIN` or `SUPER_ADMIN`) plus any dynamic role grants, which only add permissions. A plain `ADMIN` holds every operational section permission (dashboard, review, reports, users, listings, blog, new books, donations, limits, modules, areas, audit). A `SUPER_ADMIN` holds everything. A plain user whose dynamic role grants a section permission can use that section's endpoints. **Super Admin** means role `SUPER_ADMIN` only; those endpoints can never be opened by a dynamic role grant.
- Admin handlers use a shared guard. With that guard, a caller with no session gets `401 { "error": "Unauthorized" }`, a signed-in caller without the section permission gets `403 { "error": "Forbidden" }`, a non Super Admin calling a Super Admin endpoint gets `403 { "error": "Super Admin only" }`, and anyone who can open the admin panel but has not set up TOTP two-factor authentication gets `403` with `{ "error": "TOTP setup required", "needTwoFactor": true, "totpSetupRequired": true }` on every guarded endpoint.
- Documentation (`documentation.view`) and Site Settings (`site_settings.basic`, `site_settings.technical`) are not part of a plain `ADMIN` role. They open only for the Super Admin or a dynamic role grant. Role management and MCP keys are Super Admin only and can never be granted by a role.
- **Cron secret**, **MCP key** and **webhook secret** authentication are described in their own sections.

### Two-factor window for sensitive admin actions

Some destructive or sensitive admin actions additionally require a fresh TOTP verification inside a 15 minute window. When the window has expired, the handler returns `403 { "error": "TOTP verification required", "needTwoFactor": true }` and does nothing. The client is expected to collect a code through `POST /api/auth/totp/challenge` and then retry the original request. The actions gated this way are: saving site settings (including logo/favicon upload, cache purge, Telegram webhook registration and the phone-verification toggle), creating, editing or deleting a role, assigning or unassigning a role, rejecting a listing in review, deleting or rejecting a listing from admin listings, deleting a blog post, deleting a new book, deleting an area, deleting old audit entries, unbinding a user's phone (directly or through a report), deleting an MCP key, and revealing an MCP key. Entering the Site Settings page needs no extra code; only the save asks. Separately, login 2FA (14 Dec 2026): a user with TOTP enrolled must pass a TOTP or backup-code challenge once per login session before using the site. Until then every API except `/api/auth/*` and `/api/brand/*` answers `403 { "error": "Login verification required", "needLoginTwoFactor": true }`, and the UI redirects to `/totp-challenge`. A new Google login asks again; a verified session is not re-asked.

### Pagination

List endpoints accept `?page=` (1 based, values below 1 are treated as 1) and return `total`, `page`, `perPage` and `totalPages` alongside their items, unless noted otherwise. Public and user list endpoints use a fixed page size, stated per endpoint, and ignore `perPage`. Admin list endpoints accept `?perPage=` as well: the default is 10 (20 for areas and audit) and the maximum is 50.

### Errors

Errors are JSON with a single message field, `{ "error": "..." }`, plus extra fields where noted (for example `needTwoFactor`). Common codes: `400` invalid input or invalid JSON, `401` not signed in or bad secret, `403` wrong role, TOTP required, or a disabled module, `404` not found, `409` conflict, `410` removed endpoint, `429` rate or quota limit reached, `500` server failure, `502` an upstream service rejected the call, `503` a needed service is not configured. Most messages are English. A few user facing messages are bilingual Bengali and English (donation TrxID errors) or Bengali only (Telegram settings errors); those are flagged in place.

### Rate limits

Sensitive endpoints are rate limited per user and per IP per hour, with admin-set limits in Site Settings TECHNICAL (0 turns one limit off). Phone OTP is limited per phone number per hour and per day and per IP per hour, checked before any SMS is sent. A blocked request returns `429` with a Bangla and English message, a `code`, `retryAfterSeconds`, and a `Retry-After` header. Counters are DB-backed (`RateLimitHit` rows, hashed IPs) so they hold across serverless instances. Full table and design notes: `docs/rate-limits.md` in the repo.

### Common shapes

A **listing card** (feed, profile, my-listings, similar listings, favourites) has: `id`, `slug`, `title`, `author`, `categoryKey`, `categoryBn`, `categoryEn`, `condition` (`NEW`, `GOOD` or `FAIR`), `price`, `originalPrice`, `areaBn`, `areaEn`, `areaSlug`, `createdAt`, `coverUrl`, `status` (lowercase, for example `active`, `reserved`, `sold`, `review`, `assumed_sold`, `rejected`, `hidden`, `expired`), `seller` (`id`, `name`, `firstName`, `phoneVerified`, `confirmedDeals`), `proposalCount`, `module` (enum value such as `BOOKS` or `MESS_SEATS`), `gender`, `swapWanted` and `bundleItems`. The last three are only meaningful for their modules and are `null` or empty otherwise. A seller phone number is never part of a card.

A **blog card** has: `id`, `slug`, `titleBn`, `titleEn`, `excerpt`, `coverImageUrl`, `category`, `tags`, `authorName`, `authorNameOverride`, `readingMinutes`, `status` (`DRAFT` or `PUBLISHED`), `publishedAt` and `createdAt`. `authorName` is the displayed byline: the optional `authorName` override stored on the post when set, otherwise the author user's display name. `authorNameOverride` is the raw override (or null) for the admin editor. A full blog post adds `content` (a Tiptap JSON document) and, on the public article endpoint, `related` (blog cards).

A **proposal mini** object (inside listing detail and my-listings) has: `id`, `buyerId`, `buyerName`, `buyerFirstName`, `buyerImage` (Google profile picture URL or `null`), `declineReason`, `buyerBlocked`, `buyerPhoneVerified`, `buyerDeals`, `offerPrice`, `meetupPoint`, `preferredTime`, `preferredTimeAt`, `note`, `contact`, `buyerPhone`, `sellerNote`, `sellerShareContact`, `status` and `createdAt`. It is only sent to the listing seller, or to the buyer for their own proposal. Buyer contact and account phone reach the seller only after accept or reserve. Seller note reaches the buyer only after accept or reserve.

Timestamps are ISO 8601 strings. Prices are plain numbers in taka.

## Public APIs

No login is needed for these endpoints. Module flags still apply: a module that is turned off returns an empty list from its feed endpoints rather than its content.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/listings` | Public | Listing feed, ACTIVE listings only, 8 per page |
| GET | `/api/listings/[id]` | Public, more for owner, buyer and authorized admin | One listing by id or slug, with similar listings for ACTIVE only |
| GET | `/api/categories` | Public | Enabled book categories with active listing counts |
| GET | `/api/modules` | Public | Module on/off flags |
| GET | `/api/areas` | Public | Effectively enabled AREA nodes for filters |
| GET | `/api/addresses` | Public | Children of an address node for the location picker |
| GET | `/api/blog` | Public | Published blog posts, 8 per page |
| GET | `/api/blog/[slug]` | Public | One published blog post with related posts |
| GET | `/api/gallery` | Public | Published Gallery items (photos and YouTube videos) |
| GET | `/api/donations` | Public | Public donor list, 10 per page, latest 50 only |
| POST | `/api/donations` | Public, signed-in to share a name | Record a donation by TrxID |
| GET | `/api/support-info` | Public | Donation payment instructions and methods |
| GET | `/api/meetup-points` | Public | Admin-configured meetup place suggestions for the proposal form |
| GET | `/api/home-stats` | Public | Real home counts: active listings, students, enabled areas, completed exchanges |
| GET | `/api/site-info` | Public | Public site info such as contact email from Site Settings |
| GET | `/api/users/[id]` | Public | Public profile and the user's listing history, 8 per page |
| GET | `/api/new-books` | Public | New books catalogue, 8 per page |
| GET | `/api/brand/logo` | Public | Redirect to the Site Settings logo |
| GET | `/api/brand/favicon` | Public | Redirect to the Site Settings favicon |

### Listing feed and detail

`GET /api/listings` query parameters: `q` (search text), `category` (category key, or `all`), `area` (area slug or id, or `all`), `page`, `module` (module key, default `books`; known keys are `books`, `new_books`, `mess_seats`, `household_items`, `mess_leaving_bundle`, `giveaway`, `book_swap`), `sort` (`newest`, `price_asc` or `price_desc`; anything else means `newest`), `condition` (`NEW`, `GOOD` or `FAIR`) and `maxPrice`. An unknown module key returns `400 { "error": "Unknown module" }`. A module that is off, or whose area scope is `SELECTED_AREAS` with no selected area matching the request, returns an empty page with `total: 0` and `totalPages: 0`. Response: `{ items, total, page, perPage, totalPages }` where items are listing cards.

`GET /api/listings/[id]` accepts a listing id or slug. ACTIVE listings are public. A listing in any other status returns `404 { "error": "Listing not found" }` to everyone except its seller, its accepted or reserved buyer, and a signed-in admin who passes the `admin.review` or `admin.listings` permission gate including mandatory TOTP setup (this is what lets Telegram View Product open a pending listing). Response: `{ listing, status }` where `status` is the lowercase listing status and `listing` is a listing card plus `description`, `edition`, `youtubeVideoId`, `viewCount`, `images` (array of `{ url, source }`), `reservedUntil`, `reservedProposalId`, `isOwn`, `isAdminViewer`, `canReview`, `canManageListings`, `isReservedBuyer`, `sellerPhone`, `myProposal`, `proposals` and `similar` (up to 4 listing cards, ACTIVE listings only). `isAdminViewer` is true when the viewer passed that admin gate. `canReview` is true only with `admin.review` and when the viewer is not the seller, and drives the floating Accept/Deny bar on a REVIEW detail page. `canManageListings` is true only with `admin.listings` and when the viewer is not the seller, and drives Hide/Reactivate/Delete on the detail page. `sellerPhone` is only filled for the accepted or reserved buyer when the seller kept contact sharing on, and for the authorized admin viewer. `proposals` (proposal mini objects) is only filled for the seller. `myProposal` is the viewer's latest proposal or `null`, with `myProposalCount` (how many proposals the viewer has sent on this listing) and `myBlocked` (the seller blocked the viewer from this listing). Viewing an ACTIVE listing that is not your own increments its view count, except for an authorized admin viewer; non-public views never increment it.

### Categories, modules, areas and addresses

`GET /api/categories` returns `{ categories }`, each item `{ key, labelBn, labelEn, count }` where `count` is the number of ACTIVE book listings in that category. Only enabled categories are returned, in sort order.

`GET /api/modules` returns `{ modules }`, each item `{ key, labelBn, labelEn, isEnabled, isLocked }`. The optional query parameter `keys` takes a comma separated list of module keys and limits the reply to those keys.

`GET /api/areas` returns `{ areas }`, each item `{ id, slug, nameBn, nameEn }`, for AREA level nodes that are effectively enabled (the node and every ancestor are on).

`GET /api/addresses` takes an optional `parentId` query parameter and returns a bare JSON array of that node's effectively enabled children: `{ id, slug, nameBn, nameEn, level, hasChildren }`. Without `parentId` it returns the Divisions. Levels run Division, District, Upazila, Area.

### Blog

`GET /api/blog` query parameters: `q` (matches Bangla title, English title or excerpt), `category` (exact category text) and `page`. Only PUBLISHED posts are returned, newest first, 8 per page. Response: `{ items, total, page, perPage, totalPages, categories }` where items are blog cards and `categories` is an array of `{ category, count }` over all published posts.

`GET /api/blog/[slug]` returns `{ item }`, a full blog post with `content` and up to 3 `related` cards from the same category. A draft or unknown slug returns `404 { "error": "post not found" }`.

### Gallery

`GET /api/gallery` query parameters: `type` (`all`, `video` or `photo`; anything else means `all`), `sort` (`manual` for the admin-arranged order, `newest` or `oldest`; anything else means `manual`), `page` and `perPage` (default 12, max 50; the home section asks for `perPage=6`). Only published items are returned. Response: `{ items, total, page, perPage, totalPages }` where each item is `{ id, type, titleBn, titleEn, descriptionBn, descriptionEn, youtubeId, photoUrl, createdAt }`. `type` is `VIDEO` or `PHOTO`. Descriptions are Tiptap JSON documents or `null`. Videos are YouTube only: `youtubeId` is the extracted video id (thumbnail `https://img.youtube.com/vi/<id>/maxresdefault.jpg` with `hqdefault.jpg` fallback in the 16:9 card frame, embed `https://www.youtube-nocookie.com/embed/<id>`).

### Donations and support info

`GET /api/donations` takes `page` and returns `{ donors, page, totalPages, total }`, 10 per page, newest first, capped at the latest 50 records. Each donor is `{ id, name, createdAt }`. `name` is `null` when the donor did not agree to share it. Amounts, phone numbers, TrxIDs and emails are never returned here.

`POST /api/donations` body: `{ trxId, amount, shareName }`, sent only to this backend; the payment API URL, path and bearer key never reach the browser. `trxId` is required, whitespace is stripped, it is uppercased, and it must be at least 6 characters. `amount` is always required (integer, 1 to 1,000,000, friendly bilingual `400` otherwise). When `shareName` is `true` the caller must be signed in (`401` otherwise) and the saved name is the account name; when it is `false` or absent the record is fully anonymous even for a signed-in caller. A TrxID that was already recorded returns a friendly bilingual `400` before any external call. STRICT: a record is saved only after the backend payment verification API confirms success; no API success means nothing is saved, and there is no unverified save path. If verification is disabled or not configured (missing base URL/path), the endpoint refuses with a neutral bilingual `503` (online verification could not be completed right now, please try again after a while) and saves nothing; the support page shows the same neutral notice and disables submit in that state, without hinting at any admin or setup state (`GET /api/support-info` exposes only the `paymentVerificationAvailable` boolean). The server-side verification request body is `{ txnId, amount, pkg, note? }` where `pkg` is the configured `payment_verify_pkg` or `HatBodol` when blank, so it is always sent. The optional admin `payment_verify_note` extends the note string: with name sharing on, `note` is `Donor: <name> <<email>>`, or `Donor: <name> <<email>> | <admin note>` when the admin note is set; with sharing off (anonymous, no login needed, and the donor name never appears on the public list), `note` is the admin note on its own, or omitted entirely when the admin note is empty. On API success (`success: true` on a 2xx answer) the record saves `status: VERIFIED`, the admin-only amount, and `verifiedAt`, returning `201 { ok: true, donation: { id, trxId } }`. The upstream body is parsed as JSON whatever the HTTP status, because business failures arrive as HTTP `400` with a structured `success: false` body: already redeemed and wrong service keep their specific bilingual `400` messages at that status, and any other structured `success: false` returns a friendly bilingual `400` saying no payment record was found for this Transaction ID, to check the TrxID and amount, and that the payment may take a little time to arrive. Only a true transport problem (network, timeout, upstream `5xx`, an unparseable or non-API body, or auth/endpoint wording) returns the neutral bilingual `503`. Raw upstream messages never reach the client. Every failure saves nothing. Amount, TrxID and email are never in the public donor list.

`GET /api/support-info` returns `{ paymentBn, paymentEn, verifyNoteBn, verifyNoteEn, methods, paymentVerificationAvailable }`. The four text fields are the admin configured donation instructions and verification notes (Tiptap JSON stored as a string), each `null` when unset. `methods` lists only configured payment methods that have a number, each `{ label, number, name }` with `name` possibly `null`. `paymentVerificationAvailable` is true only when verification is enabled and configured, and tells the support page whether submit can run.

### Brand logo and favicon

`GET /api/brand/logo` and `GET /api/brand/favicon` answer `307` with `Cache-Control: no-store`, redirecting to the logo/favicon configured in Site Settings, or to the bundled fallback logo when the setting is empty or invalid. Every logo surface (header, mobile drawer, footer, login, onboarding, admin chrome, 404, offline), the browser tab icon, the apple touch icon, Open Graph / Twitter images and the PWA manifest point at these endpoints, and `/favicon.ico` redirects to the favicon endpoint so the configured favicon wins over the static file. Any other asset name returns `404`.

### Public profile and new books

`GET /api/users/[id]` takes `page` and returns `{ user, items, total, page, perPage, totalPages }`. `user` is the public profile: `id`, `name`, `firstName`, `image`, `phoneVerified`, `confirmedDeals`, `supporter`, `createdAt`, `areaBn`, `areaEn`, `activeListings`, `reservedListings`, `soldListings` and `totalListings`. Sold counts include `SOLD` and `ASSUMED_SOLD`. `items` are listing cards for the user's public listing history (`ACTIVE`, `RESERVED`, `SOLD` and `ASSUMED_SOLD`), 8 per page. Email, phone and address are never returned. An unknown user returns `404 { "error": "User not found" }`.

`GET /api/new-books` query parameters: `q` (matches title, author or publisher), `section` (section key, or `all`) and `page`. While the `new_books` module is off it returns an empty page. Response: `{ items, total, page, perPage, totalPages }`, 8 per page, each item `{ id, title, author, publisher, price, mrp, stock, status, coverIndex, sectionKey, sectionBn, sectionEn, createdAt }`.

## User APIs

All endpoints in this section need a signed-in session and return `401 { "error": "Unauthorized" }` without one. Ownership rules (seller only, buyer only) are enforced inside the handlers and their service functions; breaking them returns `400` with the service's message unless noted otherwise.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/listings` | Signed-in user | Create a listing |
| POST | `/api/listings/[id]/sold` | Signed-in user | Mark a listing sold (seller or reserved buyer) |
| POST | `/api/listings/[id]/revert-sold` | Seller or admin (`admin.listings`) | Revert a sold listing to Active within the revert window |
| POST | `/api/listings/[id]/release` | Signed-in user | Release a reservation back to ACTIVE (seller) |
| POST | `/api/listings/[id]/reactivate` | Signed-in user | Reactivate an assumed sold listing within 7 days (seller) |
| GET | `/api/my-listings` | Signed-in user | Own listings by tab, 10 per page |
| GET | `/api/onboarding` | Signed-in user | Whether onboarding is done |
| POST | `/api/onboarding` | Signed-in user | Save area, language and theme |
| GET | `/api/profile` | Signed-in user | Own profile, stats, favourites, weekly posts left |
| GET | `/api/profile/phone` | Signed-in user | Own phone and verification status |
| POST | `/api/profile/phone` | Signed-in user | Save own phone number |
| POST | `/api/profile/phone/otp/request` | Signed-in user | Send a phone verification SMS code |
| POST | `/api/profile/phone/otp/confirm` | Signed-in user | Confirm a phone verification SMS code |
| GET | `/api/proposals` | Signed-in user | Sent or received proposals, 10 per page |
| POST | `/api/proposals` | Signed-in user | Send a proposal on a listing |
| POST | `/api/proposals/[id]/accept` | Signed-in user | Accept a proposal and reserve the listing (seller) |
| POST | `/api/proposals/[id]/reject` | Signed-in user | Decline a proposal (seller) |
| GET | `/api/notifications` | Signed-in user | Own notifications, 20 per page |
| PATCH | `/api/notifications` | Signed-in user | Mark one or all notifications read |
| POST | `/api/push/tokens` | Signed-in user | Register this device FCM token |
| DELETE | `/api/push/tokens` | Signed-in user | Remove this device FCM token |
| GET | `/api/push/status` | Signed-in user | Push configured state, toggle, device count |
| PATCH | `/api/push/preferences` | Signed-in user | Master push toggle |
| POST | `/api/push/test` | Signed-in user | Test push to own devices |
| POST | `/api/reports` | Signed-in user | Report a listing or a user |
| POST | `/api/uploads` | Signed-in user | Upload one image (multipart), optimised to WebP server-side |
| GET | `/api/uploads/limits` | Public | Configured upload limits (size, ratio, quality) |
| POST | `/api/auth/totp/setup` | Signed-in user | Start TOTP setup, returns secret and QR code |
| POST | `/api/auth/totp/verify` | Signed-in user | Confirm TOTP setup with a first code |
| POST | `/api/auth/totp/challenge` | Signed-in user | Answer a TOTP challenge, opens the 15 minute window |
| GET | `/api/auth/totp/status` | Signed-in user | TOTP state for client redirects |

### Creating and managing listings

`POST /api/listings` body fields: `title` (required, max 120 characters), `author` (required for the `books` module), `categoryKey` (defaults to `general` when empty), `areaSlug` (required, must be an effectively enabled AREA), `description` (required, max 1000 characters, must not contain a run of 5 or more digits, which is how phone numbers are blocked), `price` (required and above 0, max 100000; forced to 0 for the `giveaway` module), `originalPrice` (optional), `module` (module key, default `books`), `condition` (`NEW`, `GOOD` or `FAIR`, default `GOOD`), `edition` (optional), `gender` (`MALE` or `FEMALE`, required for `mess_seats`), `swapWanted` (required for `book_swap`), `bundleItems` (array of strings, at least one required for `mess_leaving_bundle`, at most 20 kept), `youtubeUrl` (optional, must be a valid YouTube link) and `images` (array of at most 4 items, each `{ url, source, storageKey, providerId, sizeBytes, width, height }`; with `source: "drive"` the URL must be a valid Google Drive link and is converted to a direct link, otherwise it is stored as an uploaded image URL with its optional `storageKey`, `providerId` and `sizeBytes` so the file can later be deleted from the storage provider it was uploaded to).

Errors: `400` for invalid fields, unknown module, unknown or unavailable area, invalid Drive or YouTube link, or a new Drive image while the Drive image option is OFF; `403 { "error": "This section is not live yet" }` when the module is off; bilingual `403` for every module when mandatory phone verification is ON and the seller phone is not verified; `429 { "error": "Weekly post limit reached" }` when the weekly post limit is used up. Proposals and buying are not blocked by phone verification, only posting. Mess seats still requires gender. Success returns `201 { ok: true, id, slug, status }`. New listings normally start in `REVIEW`; trusted users go live at once, so `status` says which happened. There is no endpoint for editing a listing after creation.

`POST /api/listings/[id]/sold`, `POST /api/listings/[id]/release` and `POST /api/listings/[id]/reactivate` take no body and return `{ ok: true }`. Sold can be called by the seller or the reserved buyer. Release is seller only, returns the listing to ACTIVE and notifies the released buyer. Reactivate is seller only and only works for an assumed sold listing inside its 7 day window. Rule violations return `400` with the reason. `POST /api/listings/[id]/revert-sold` body `{ reason?, blockBuyer? }` reopens a SOLD listing as ACTIVE (proposal released, buyer blocked by default only when the buyer marked it sold). It only works within `sold_revert_window_days` (Site Settings TECHNICAL, default 3 days = 72 hours from `soldAt`; 0 means no limit, with an admin warning to keep it below `cleanup_sold_image_days` so photos still exist). After the window it returns `403 { code: "sold_revert_window_expired", deadline }` for seller and admin alike. Detail, my-listings and admin-listings payloads carry `soldRevertDeadline` and `soldRevertExpired` so the button disables with an explanation.

`GET /api/my-listings` query parameters: `tab` (`active`, `reserved`, `sold`, `review` or `assumed`; anything else means `active`) and `page`. Response: `{ items, total, page, perPage, totalPages, counts }`, 10 per page. Each item is a listing card plus `reservedUntil`, `reservedProposal` (proposal mini or `null`) and `proposals` (proposal mini array). `counts` holds the listing count for every tab.

### Onboarding, profile and phone

`GET /api/onboarding` returns `{ done }`, where done means an area is saved on the profile. `POST /api/onboarding` body: `{ areaSlug, lang, theme }`, all optional. `areaSlug` must name an effectively enabled AREA or the request returns `400`. `lang` accepts `bn` or `en` and `theme` accepts `light`, `gray` or `dark`; other values are ignored. Returns `{ ok: true }`.

`GET /api/profile` returns `{ user, stats, weeklyPosts, favorites, favoritesTotal }`. `user` has `id`, `name`, `firstName`, `email`, `image`, `phone`, `phoneVerified`, `role`, `supporter`, `confirmedDeals`, `createdAt`, `areaBn` and `areaEn`. `stats` has `confirmedDeals`, `sold` and `bought`. `weeklyPosts` has `used`, `limit` and `left`. `favorites` is the first page (8) of favourited listing cards and `favoritesTotal` the full count. An unknown user row returns `404`.

`GET /api/favorites?page=` (signed in) returns `{ items, total, page, perPage, totalPages }`, 8 per page, newest first. Sold or hidden listings stay in the list with their status so they can be seen and removed. `POST /api/favorites` body `{ listingId }` (signed in) toggles: it adds the favourite when absent (ACTIVE listings only, otherwise `409`) and removes it when present, returning `{ ok: true, favorited, listingId }`. Guests get `401`. Listing cards and detail carry `isFavorite` for the signed-in viewer.

`GET /api/profile/phone` returns `{ phone, verified, verificationRequired, otpAvailable }`. `otpAvailable` is true only when mandatory phone verification is ON and the Relay-compatible SMS gateway is configured. `POST /api/profile/phone` body: `{ phone }`. It returns the same shape on success. A malformed number returns `400 { "error": "invalid phone number" }` and a number already bound to another account returns a friendly bilingual `409`; the existing report (`phone_misuse`) and admin unbind flow handles misuse. Saving a different number clears its verified state; saving the same verified number keeps it.

`POST /api/profile/phone/otp/request` body: `{ phone? }` (the saved phone is used when omitted). It sends a 6-digit Bangla SMS code through the configured Relay-compatible gateway. Codes are stored hashed, expire in 5 minutes, allow at most 5 attempts, have a 60-second resend cooldown, and are capped at 5 per user and 5 per phone in a rolling 24 hours. Success returns `{ ok, phone, expiresInSeconds, resendAfterSeconds }`. Errors are friendly bilingual JSON with a `code`; cooldown errors also carry `retryAfterSeconds`. Raw gateway messages are never returned.

`POST /api/profile/phone/otp/confirm` body: `{ phone, code }`. Success binds the phone, stamps `phoneVerifiedAt`, and returns the phone status shape. Wrong, expired, exhausted, taken-number and unavailable states return friendly bilingual errors with a `code`. Phone verification is the maximum verification level; there is no ID verification and no L0/L1/L2 anywhere.

### Proposals

`GET /api/proposals` query parameters: `box` (`sent` or `received`; anything else means `sent`), `status` (proposal status filter) and `page`. Response: `{ items, total, page, perPage, totalPages }`, 10 per page. Each item has `id`, `listingId`, `listingTitle`, `listingPrice`, `listingCoverUrl`, `listingStatus` (lowercase), `listingSlug`, `buyerId`, `buyerName`, `buyerImage`, `buyerPhoneVerified`, `buyerDeals`, `sellerId`, `sellerName`, `sellerImage`, `sellerPhoneVerified`, `sellerDeals`, `sellerPhone`, `declineReason`, `buyerBlocked`, `offerPrice`, `meetupPoint`, `preferredTime`, `note`, `contact`, `status`, `createdAt` and `reservedUntil`. `buyerImage` and `sellerImage` are Google profile picture URLs or `null`. `buyerBlocked` is only filled in the seller (received) view. `sellerPhone` is only filled when the viewer is the buyer and the proposal is `ACCEPTED` or `RESERVED`.

`POST /api/proposals` body: `{ listingId, offerPrice, meetupPoint, preferredTime, preferredTimeAt, preferredTimeLang, note, contact, riskUnderstood }`. `listingId`, `meetupPoint` (free text, trimmed, max 80 characters), `preferredTime` (a stored label with weekday and date, max 100 characters) and `note` (max 500 characters) are required, `contact` is optional, and `riskUnderstood` must be `true`. `preferredTimeAt` is an optional ISO moment for the chosen Asia/Dhaka date and time, from a suggestion chip or the custom date and time picker. The server rejects a moment more than 5 minutes in the past or more than 31 days ahead, stores it as `Proposal.preferredTimeAt`, and derives the stored `preferredTime` label from it in `preferredTimeLang` (`bn` or `en`), so a tampered label cannot disagree with the moment. `offerPrice` must be a number at or above 0, and 0 is only accepted on a free listing priced 0. Daily and active proposal limits return `429`. Re-proposal rules: a `DECLINED` or `RELEASED` proposal never bars a fresh proposal on the same listing. Sending is refused with `409 { error, code }` when the seller blocked the buyer on this listing (`code: "blocked"`), when the buyer already has an active (`PENDING`, `ACCEPTED` or `RESERVED`) proposal on it (`code: "duplicate_active"`), or when the buyer has already sent 5 proposals on it in total (`code: "cap"`). Success returns `201 { ok: true, id }`.

`GET /api/meetup-points` returns `{ points }`, the admin-configured meetup place suggestions from Site Settings (BASIC key `proposal_meetup_points`), each `{ bn, en }`. The proposal form shows them as tap-to-fill chips with a free-text input; the buyer can always type and edit any exact place. An unset or malformed stored value falls back to the four seeded defaults (College Gate, Library, Campus Gate, Town Hall); a stored empty list stays empty and the form shows only the free-text input. Preferred-time options are generated in the client from the real calendar in Asia/Dhaka (today next slot with lead time, tomorrow afternoon and evening, upcoming Friday or Saturday morning), each label carrying weekday and date, and the chosen label is stored as `preferredTime`.

`POST /api/proposals/[id]/accept` is seller only. Body `{ sellerNote?, sellerShareContact? }`, both optional. `sellerNote` is trimmed, max 300 characters, stored as `Proposal.sellerNote` and shown to the buyer after accept. `sellerShareContact` defaults to `true`; when true the seller account phone is revealed to that buyer only, and when false it stays hidden. Accepting reserves the listing for that buyer for 72 hours, reveals the buyer contact or account phone to the seller, and notifies the buyer. Returns `{ ok: true }`. An unknown proposal returns `404`, and a listing that is not ACTIVE returns `400`. `POST /api/proposals/[id]/reject` is seller only. Body `{ reason?, block? }`, both optional; an empty body declines with no reason. `reason` is trimmed, max 300 characters, stored as `declineReason` (empty becomes `null`), shown to the proposer in their proposals list and in the decline notification. `block: true` also creates a per-listing block: that buyer cannot propose again on this listing, other listings are unaffected. Only a `PENDING` proposal can be declined, and only by the listing seller; an admin cannot decline or block on the seller's behalf. Decline and block are audit-logged (`proposal.decline`, `listing_block.create`). Returns `{ ok: true }`.

`POST /api/listings/[id]/unblock` is seller only. Body `{ buyerId }`. It removes that buyer's per-listing block so they may propose on the listing again, subject to the 5-proposal cap. Audit-logged as `listing_block.remove`. Returns `{ ok: true }`, or `400` when the caller is not the seller or the buyer is not blocked.

### Notifications, reports and uploads

`GET /api/notifications` takes `page` and returns `{ items, total, unread, page, perPage, totalPages }`, 20 per page, newest first. Each item has `id`, `type`, `titleBn`, `titleEn`, `bodyBn`, `bodyEn`, `listingId`, `listingSlug`, `proposalId`, `isRead` and `createdAt`. `PATCH /api/notifications` body is either `{ id }` to mark one notification read or `{ all: true }` to mark all read. It returns `{ ok: true }`, or `400` when neither field is given.

Push notifications (Firebase FCM, optional; setup in `docs/firebase-push.md`). `POST /api/push/tokens` body `{ token, platform? }` registers this browser/device for the signed-in user; the token is unique, so the same browser under a different user reassigns the row, and the token is subscribed server-side to the `all_users` topic. `DELETE /api/push/tokens` body `{ token }` removes this device token and unsubscribes it (logout and toggle off use it). `GET /api/push/status` returns `{ serverConfigured, clientConfigured, topic, enabled, tokenCount }`, booleans and counts only, never secret values. `PATCH /api/push/preferences` body `{ enabled }` flips the master toggle; turning it off deletes every device token and unsubscribes them. `POST /api/push/test` sends a test push to the caller's own devices only and returns `{ ok, sent, pruned, configured }`. The background worker is served at `GET /firebase-messaging-sw.js` with the public Firebase config injected from env. When Firebase is unconfigured, push no-ops and in-app notifications are unchanged. Admin: `GET /api/admin/push/status` (permission `site_settings.technical`) returns configured booleans, topic and registered device count. `POST /api/admin/push/broadcast` body `{ title, body, link? }` sends to the `all_users` topic; title max 100 and body max 300 characters, link must be a site path or https URL, the TOTP sensitive window is required, and the send is audit-logged as `push.broadcast`. Unconfigured returns `503` with setup guidance. `POST /api/admin/cleanup/run` (same permission and TOTP window) runs garbage cleanup now and returns counts (including `orphanUploadsDeleted`, `orphanUploadsRescued`, `orphanUploadFailures` `expiredSessionsDeleted` and `resolvedReportsDeleted`); the daily cron is `GET /api/cron/cleanup` with `Authorization: Bearer <CRON_SECRET>`.

`POST /api/reports` body: `{ listingId, targetUserId, reason, details }`. Exactly one of `listingId` and `targetUserId` must be given. `reason` must be one of `suspicious_price`, `phone_or_address`, `fake_book`, `safety_issue`, `phone_misuse` or `other`. `details` is optional, max 1000 characters. Reporting yourself returns `400`; an unknown listing or user returns `404`. A `safety_issue` report is stored with urgent priority, others with normal priority. Reporting a listing increments its report count. Success returns `201 { ok: true, id }`.

`POST /api/uploads` is multipart form data with one `file` field holding an image (raw cap 20 MB) and an optional `kind` field (`listing`, `blog-cover`, `blog-inline`, `gallery` or `upload`). The frontend shrinks to the configured max dimension and ratio as WebP before sending, stepping quality down to the configured KB limit, and the server cross-checks: anything oversized, off-ratio or not WebP is re-optimised server-side (centre crop, resize so the longer side fits the max dimension, WebP, quality stepped down to the KB limit) before it is stored on the active storage provider. The `gallery` kind is the one exception to the crop: the original ratio is kept and only the dimension, WebP format and KB limit apply. Success returns `201 { ok: true, url, storageKey, providerId, sizeBytes, width, height }`, and the returned values are what `POST /api/listings` expects in its `images` array. The upload is recorded as a `PENDING` `StoredFile` with the uploader; saving the listing, blog post or gallery item marks it `ATTACHED`, and a never-saved upload is removed by orphan cleanup (see the cleanup cron below). A non-image, an unprocessable image, or a result still over the configured size returns `400`. When image storage is not configured the endpoint returns `503` and the caller is expected to fall back to a Google Drive link in the listing body. An upload failure returns `500`.

`GET /api/uploads/limits` is public and returns the configured upload limits `{ maxDimension, maxSizeKb, maxPhotos, ratio, ratioLabel, quality }` from Site Settings, so the frontend shrinks images to the same limits the server enforces. `maxDimension` (px, default 1000) caps the longer side of the image (width or height, whichever is bigger), combined with the aspect-ratio centre crop, so ratio 4:3 at dimension 1000 gives at most 1000x750 and smaller images are never upscaled. `maxSizeKb` (default 200) caps the stored WebP file size; quality steps down until the file fits. `driveEnabled` (default true) says whether the post flow may offer the Google Drive URL option; when false the server rejects new Drive images while existing Drive images keep displaying. Drive thumbnail images render through Next Image optimisation for `drive.google.com`.

### TOTP two-factor authentication

`POST /api/auth/totp/setup` takes no body. It generates a fresh secret, stores it encrypted with TOTP still off, and returns `{ otpauthUrl, qrDataUrl, secret }`. The plain secret is returned only here. If the server encryption key is missing or malformed it returns `500 { "error": "encryption_key" }`. An unknown user returns `404`.

`POST /api/auth/totp/verify` body: `{ code }`. It checks the code against the secret stored by setup. On success TOTP is enabled, the 15 minute window is opened, and it returns `{ ok: true }`. Calling it before setup returns `400 { "error": "Run setup first" }` and a wrong code returns `400 { "error": "Wrong code" }`.

`POST /api/auth/totp/challenge` body: `{ code }`. For a user who already has TOTP enabled, a correct TOTP or backup code stamps this login session verified, opens the 15 minute window, and returns `{ ok: true }`. Attempts are rate limited and audited (`totp.login_verify`, `totp.login_verify_failed`, `totp.backup_code_used`). If TOTP is not enabled it returns `400 { "error": "TOTP is not enabled" }`; a wrong code returns `400 { "error": "Wrong code" }`.

`GET /api/auth/totp/status` returns `{ totpEnabled, usersEnabled, usersRequired, isAdmin, isSuperAdmin, canPanel, permissions, needsSetup, panelNeedsSetup, needsChallenge, needsLoginChallenge, loginVerified, windowValid }`. `canPanel` says whether the user can open the admin panel at all and `permissions` lists their effective permission keys. Admins always need TOTP. Regular users need it only when the admin has enabled TOTP for users and marked it required. `panelNeedsSetup` is true when a panel user has not finished TOTP setup. `needsChallenge` is true when TOTP is enabled but the 15 minute window has expired. `needsLoginChallenge` is true when TOTP is enrolled and this login session has not passed the login challenge yet; the client must send the user to `/totp-challenge` and APIs stay blocked until it passes. The secret is never returned here.

## Admin APIs

Admin endpoints need the permission for their section unless the Auth column says Super Admin. The section permissions are `admin.dashboard`, `admin.review`, `admin.reports`, `admin.users`, `admin.listings`, `admin.blog`, `admin.gallery`, `admin.new_books`, `admin.donations`, `admin.limits`, `admin.modules`, `admin.areas`, `admin.audit`, `documentation.view`, `site_settings.basic` and `site_settings.technical`. The shared guard and TOTP rules from Conventions apply, including the `403 needTwoFactor` response for the sensitive actions listed there. Most write actions are written to the audit log. List endpoints accept `page` and `perPage` (default 10, max 50) unless noted otherwise.

### Dashboard

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/dashboard` | Admin | Dashboard totals, sales chart data, top areas, recent activity |

`GET /api/admin/dashboard` takes an optional `range` query parameter: `30` means the last 30 days, anything else means the last 7 days. Response: `{ range, totals, salesByDay, topAreas, recentActivity }`. `totals` has `users`, `activeListings`, `pendingReview`, `openReports`, `proposalsToday`, `proposalsRange`, `salesRange`, `donationsMonth`. `salesByDay` is an array of `{ label, count }`, oldest first, with Bengali weekday labels. `topAreas` holds up to 5 items of `{ areaId, nameBn, nameEn, count }` by active listings. `recentActivity` holds the latest 10 audit entries as `{ id, action, entityType, entityId, createdAt, actorName }`.

### Review queue

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/review` | Admin | Listings awaiting review, oldest first |
| POST | `/api/admin/review` | Admin | Bulk approve listings |
| PATCH | `/api/admin/review/[id]` | Admin | Approve or reject one listing |

`GET /api/admin/review` returns `{ items, total, page, perPage, totalPages }`. Each item has `id`, `slug`, `title`, `author`, `price`, `originalPrice`, `description`, `flagReasons`, `reportCount`, `createdAt`, `categoryKey`, `categoryBn`, `categoryEn`, `areaBn`, `areaEn`, `sellerId`, `sellerName`, `sellerPhoneVerified`, `sellerDeals` and `coverUrl`.

`POST /api/admin/review` body: `{ ids, action: "approve" }`, with 1 to 50 ids. Only listings still in `REVIEW` are approved; ids that are already live are skipped. Returns `{ approved }` with the number actually approved. Each approval posts to the Telegram channel when enabled and updates the original Telegram review message when its chat/message IDs were recorded. Any other action, or a missing ids array, returns `400`.

`PATCH /api/admin/review/[id]` body: `{ action: "approve" }` or `{ action: "reject", reason }`. Approve moves the listing to `ACTIVE`, posts it to the Telegram channel when enabled, and updates the original Telegram review message when its chat/message IDs were recorded. Reject moves it to `REJECTED`, stores `reason` (max 500 characters) as the review note, needs the TOTP window, and likewise updates the original Telegram review message. The seller is notified either way. Returns `{ ok: true, status }`. An unknown listing returns `404` and a listing that is not awaiting review returns `400`. The floating Accept/Deny bar on the listing detail page calls this same endpoint.

### Reports

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/reports` | Admin | Report list with reporter, listing and reported user |
| PATCH | `/api/admin/reports/[id]` | Admin | Resolve or escalate one report |
| POST | `/api/admin/reports/[id]/hide-listing` | Admin | Hide the reported listing and resolve the report |
| POST | `/api/admin/reports/[id]/unbind-phone` | Super Admin, TOTP window | Remove the reported user's phone and resolve the report |

`GET /api/admin/reports` query parameters: `status` (`open` for OPEN only, `resolved` for ACTION_TAKEN and DISMISSED, `all` for everything; any other value is matched against the stored status directly), `priority` (`URGENT` or `NORMAL`) and the pagination parameters. Response: `{ items, total, openCount, page, perPage, totalPages }`. Each item has `id`, `reason`, `details`, `priority`, `status`, `actionTaken`, `createdAt`, `resolvedAt`, `reporterName`, `reporterId`, `listingId`, `listingSlug`, `listingTitle`, `targetUserId`, `targetUserName`, `targetUserPhone` and `resolvedByName`.

`PATCH /api/admin/reports/[id]` body: `{ status, actionTaken }` where `status` is `ACTION_TAKEN`, `DISMISSED` or `ESCALATED` and `actionTaken` is optional text (max 500 characters). Resolving stamps the resolution time and admin and notifies the reporter; escalating does not. Returns `{ ok: true, status }`. An unknown report returns `404`.

`POST /api/admin/reports/[id]/hide-listing` takes no body, hides the reported listing, resolves the report with the action noted as listing hidden, and returns `{ ok: true }`. A report with no listing returns `400`.

`POST /api/admin/reports/[id]/unbind-phone` takes no body, removes the reported user's phone, resolves the report with the action noted as phone removed, and returns `{ ok: true }`. A report with no reported user returns `400` and a reported user with no phone returns `404`.

### Users

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/users` | Admin | Search and filter users |
| PATCH | `/api/admin/users/[id]` | Admin, Super Admin for role changes | Change role, suspend or restore a user |
| PATCH | `/api/admin/users/[id]/phone` | Super Admin | Mark a user's phone verified |
| DELETE | `/api/admin/users/[id]/phone` | Super Admin, TOTP window | Unbind a user's phone |
| GET | `/api/admin/users/[id]/listings` | Admin | One user's listings |
| PATCH | `/api/admin/users/[id]/listings/[listingId]` | Admin | Hide one of a user's listings |

`GET /api/admin/users` query parameters: `q` (searches name, email and phone), `filter` (`all`, `phone_verified`, `phone_unverified`, `suspended` or `admin`; anything else means `all`) and the pagination parameters. Response: `{ items, total, page, perPage, totalPages }`. Each item has `id`, `name`, `email`, `phone`, `phoneVerified`, `role`, `confirmedDeals`, `suspended`, `createdAt`, `areaBn`, `areaEn`, `postsCount` and `proposalsCount`.

`PATCH /api/admin/users/[id]` body is one of `{ action: "role", role }` with `role` one of `USER`, `ADMIN`, `SUPER_ADMIN` (Super Admin only; a Super Admin cannot demote themselves), `{ action: "suspend", reason }` (reason optional, max 500 characters; an admin cannot suspend themselves) or `{ action: "restore" }`. Returns `{ ok: true, role }` for a role change and `{ ok: true, suspended }` for suspend and restore. An unknown user returns `404`, an unknown action or invalid role returns `400`, and a role change by a non Super Admin returns `403`.

Both phone endpoints are Super Admin only through the shared guard. `PATCH /api/admin/users/[id]/phone` body must be `{ verified: true }`; it marks the user's phone verified and returns `{ ok: true }`, or `404` when the user has no phone. `DELETE /api/admin/users/[id]/phone` unbinds the phone and returns `{ ok: true }`, or `404` when there is no phone. Only the DELETE needs the TOTP window.

`GET /api/admin/users/[id]/listings` returns `{ items, total, page, perPage, totalPages }`, newest first. Each item has `id`, `slug`, `title`, `price`, `status`, `createdAt`, `areaBn`, `areaEn` and `coverUrl`. `PATCH /api/admin/users/[id]/listings/[listingId]` body must be `{ action: "hide" }`. It hides the listing and returns `{ ok: true, status: "HIDDEN" }`. A listing that does not belong to that user returns `404`.

### Listings

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/listings` | Admin | All listings, searchable and filterable by status |
| PATCH | `/api/admin/listings/[id]` | Admin | Hide, unhide, reject or delete one listing |

`GET /api/admin/listings` query parameters: `status` (`all` for every listing regardless of status, or one of `REVIEW`, `ACTIVE`, `RESERVED`, `SOLD`, `ASSUMED_SOLD`, `EXPIRED`, `REJECTED`, `HIDDEN`; case-insensitive, anything unknown means `all`), `q` (searches listing ID, slug, title, author, and seller name, email and phone) and the pagination parameters. Response: `{ items, total, counts, page, perPage, totalPages }`, newest first. `counts` holds `all` plus one lowercase key per status, computed with the search text applied but without the selected status tab, so tab counts always match what each tab returns. Each item has `id`, `slug`, `title`, `author`, `price`, `status`, `createdAt`, `categoryBn`, `categoryEn`, `areaBn`, `areaEn`, `sellerId`, `sellerName`, `coverUrl`, `proposalsCount` and `reportsCount`. The admin UI debounces search input by 350ms, resets to page 1 on a new search, and cancels superseded requests.

`PATCH /api/admin/listings/[id]` body: `{ action, reason }` where `action` is `hide`, `unhide`, `reject` or `delete` and `reason` is optional text (max 500 characters, stored as the review note on reject). Hide and unhide are reversible and need no TOTP window; unhide only works from `HIDDEN` and returns the listing to `ACTIVE`. Reject and delete are destructive and need the TOTP window; delete removes the listing row and its images, deleting each uploaded file from its original storage provider. Returns `{ ok: true, status }` with status `HIDDEN`, `ACTIVE`, `REJECTED` or `DELETED`. An unknown listing returns `404` and an unknown action returns `400`. The floating admin bar on the listing detail page calls this same endpoint for Hide (ACTIVE), Reactivate (HIDDEN) and Delete (any non-REVIEW status), with confirmation dialogs and TOTP retry.

### Blog

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/blog` | Admin | Blog posts including drafts |
| POST | `/api/admin/blog` | Admin | Create a blog post as DRAFT |
| GET | `/api/admin/blog/[id]` | Admin | One blog post with its content, for the editor |
| PATCH | `/api/admin/blog/[id]` | Admin | Edit a post, or publish or unpublish it |
| DELETE | `/api/admin/blog/[id]` | Admin, TOTP window | Delete a blog post |

`GET /api/admin/blog` query parameters: `status` (`DRAFT`, `PUBLISHED` or `all`), `q` (matches Bangla title, English title or excerpt) and the pagination parameters. Response: `{ items, total, page, perPage, totalPages }` with blog cards, newest first. Note the card shape has no status field; use the status filter to tell drafts from published posts.

`POST /api/admin/blog` body: `{ titleBn, titleEn, excerpt, category, authorName, content, coverImageUrl, tags }`. `authorName` is an optional byline override (max 80 characters); empty or omitted shows the creating admin's own name, while ownership stays with `authorId`. `titleBn`, `excerpt`, `category` and `content` are required. `content` must be a Tiptap JSON document (`{ type: "doc", content: [...] }`). Editor image nodes may carry `widthPercent` (10 to 100) and `align` (`left`, `center`, `right`) attrs, and text may carry a `textStyle` mark with a hex `color`; the public renderer honours both and sanitises anything else away. `titleEn` is optional. `coverImageUrl` is kept only when it starts with `http://` or `https://`. `tags` is an array of strings, at most 10. Field limits: titles 200 characters, excerpt 500, category 60, each tag 40, cover URL 1000; over limit values return `400` naming the field. The slug is generated from the title and made unique automatically. A new post is always created as `DRAFT`. Success returns `201 { ok: true, item }` with a blog card.

`GET /api/admin/blog/[id]` returns `{ item, content }`, the blog card plus the Tiptap content document. `PATCH /api/admin/blog/[id]` either takes `{ action: "publish" }` or `{ action: "unpublish" }`, or edits any subset of `titleBn`, `titleEn`, `excerpt`, `category`, `authorName`, `content`, `coverImageUrl` and `tags` under the same rules as create. `authorName` as an empty string or null clears the byline override. Publishing sets `publishedAt` on first publish only. Editing never changes the status, and editing `titleBn` regenerates the slug. Publish and unpublish are idempotent. All forms return `{ ok: true, item }`. An empty edit returns `400`. `DELETE /api/admin/blog/[id]` deletes the post and returns `{ ok: true }`. An unknown post returns `404` on all three.

### Gallery

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/gallery` | Admin | All Gallery items including hidden, manual order |
| POST | `/api/admin/gallery` | Admin | Create an item at the end of the manual order |
| GET | `/api/admin/gallery/[id]` | Admin | One item, for the editor |
| PATCH | `/api/admin/gallery/[id]` | Admin | Edit, toggle visibility, or reorder |
| DELETE | `/api/admin/gallery/[id]` | Admin, TOTP window | Delete an item and its photo file |

Section permission is `admin.gallery` (plain Admin included; dynamic roles can grant it). `GET /api/admin/gallery` takes the pagination parameters and returns `{ items, total, page, perPage, totalPages }` in manual order. Admin items carry everything the public card has plus `youtubeUrl`, `photoStorageKey`, `photoProviderId`, `photoSizeBytes`, `sortOrder`, `isPublished` and `updatedAt`.

`POST /api/admin/gallery` body: `{ type, titleBn, titleEn, descriptionBn, descriptionEn, youtubeUrl, photoUrl, photoStorageKey, photoProviderId, photoSizeBytes, isPublished }`. `type` is `VIDEO` or `PHOTO`. `titleBn` is required (titles max 200 characters); `titleEn` is optional. Descriptions are Tiptap JSON documents or `null`; an empty document is stored as `null`. A `VIDEO` requires a valid YouTube URL (the video id is extracted and stored; anything else returns `400`). A `PHOTO` requires an `http(s)` `photoUrl`, normally from `POST /api/uploads` with `kind=gallery` (original ratio kept, no forced crop), with its storage key, provider id and size so deletes remove the file from its own provider. The other type's fields are always cleared. `isPublished` defaults to `true`. Success returns `201 { ok: true, item }`.

`PATCH /api/admin/gallery/[id]` takes one of three forms: `{ action: "move", direction: "up" | "down" }` swaps the manual order with the neighbour (a no-op at either end), `{ isPublished }` toggles visibility, or the full create body to edit the item (replacing the photo deletes the old file from its provider). All forms return `{ ok: true, item }`. `DELETE /api/admin/gallery/[id]` needs the TOTP window, deletes the item, removes its photo from the storage it lives on, and returns `{ ok: true }`. An unknown item returns `404` on all three.

### New books

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/new-books` | Admin | Full new books inventory, unpaginated |
| POST | `/api/admin/new-books` | Admin | Create one new book |
| PATCH | `/api/admin/new-books/[id]` | Admin | Edit one new book |
| DELETE | `/api/admin/new-books/[id]` | Admin, TOTP window | Delete one new book |

`GET /api/admin/new-books` returns `{ items }`, newest first, with no pagination and no module flag gate, so stock can be prepared before launch. Each item has `id`, `title`, `author`, `publisher`, `price`, `mrp`, `stock`, `status`, `coverIndex`, `sectionKey`, `sectionBn`, `sectionEn` and `createdAt`.

`POST /api/admin/new-books` body: `{ title, author, publisher, sectionKey, price, mrp, stock, status, coverIndex }`. `title`, `author`, `publisher` and `sectionKey` (a category key) are required. `price` and `mrp` must be numbers at or above 0. `stock` defaults to 0, `status` defaults to `in-stock` and `coverIndex` defaults to 0. An unknown section returns `400`. Success returns `201 { ok: true, book }` in the item shape above.

`PATCH /api/admin/new-books/[id]` edits any subset of `title`, `author`, `publisher`, `sectionKey`, `price`, `mrp`, `stock`, `coverIndex` and `status`. Numeric fields must be at or above 0. It returns `{ ok: true, book }` where `book` is the updated database row including its section relation, so its shape is wider than the list item shape. An empty edit returns `400` and an unknown book returns `404`. `DELETE /api/admin/new-books/[id]` returns `{ ok: true }`, or `404` for an unknown book.

### Donations

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/donations` | Admin | Donor records including TrxID and donor email |
| PATCH | `/api/admin/donations/[id]` | None | Removed endpoint, always returns 410 |

`GET /api/admin/donations` query parameters: `q` (searches sender name and TrxID) and the pagination parameters. Response: `{ items, total, page, perPage, totalPages }`, newest first. Each item has `id`, `senderName`, `trxId`, `status`, `amount`, `verifiedAt`, `createdAt`, `donorName` and `donorEmail`. `amount` is admin-only and is always recorded from the support form; `verifiedAt` is set when server-side MMS payment verification succeeded. Unlike the public donor list, this admin response includes the real name, TrxID and account email.

`PATCH /api/admin/donations/[id]` is a leftover stub. Donation verification was removed, so it always returns `410` with an error saying donations are recorded directly. It performs no authentication and changes nothing.

### Limits

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/limits` | Admin | Limit configuration rows and trusted threshold |
| PATCH | `/api/admin/limits` | Admin | Update limit values |

`GET /api/admin/limits` returns `{ rows, trustedDeals }`. Each row has `key`, `labelBn`, `labelEn`, `newUserValue` and `trustedUserValue`. `trustedDeals` is the confirmed deals threshold at which a user counts as trusted.

`PATCH /api/admin/limits` body: `{ rows, trustedDeals }`. `rows` is a required non-empty array of `{ key, newUserValue, trustedUserValue }` with integer values from 0 to 10000. `trustedDeals` is an optional integer from 0 to 100. Rows whose key does not exist are silently skipped by the update. Returns `{ ok: true }`, or `400` for a missing rows array or invalid values.

### Modules

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/modules` | Admin | Module flags with area scope |
| PATCH | `/api/admin/modules/[key]` | Admin | Turn a module on or off, set its area scope |
| GET | `/api/admin/modules/[key]/areas` | Admin | Area nodes and the module's selected areas |
| POST | `/api/admin/modules/[key]/areas` | Admin | Replace the module's selected areas |

`GET /api/admin/modules` returns `{ modules }`, each item `{ key, labelBn, labelEn, isEnabled, isLocked, scope, enableWhenActiveUsers, areaCount }`. `scope` is `ALL_AREAS` or `SELECTED_AREAS`.

`PATCH /api/admin/modules/[key]` body: `{ isEnabled, scope }`, either or both. `isEnabled` must be a boolean and `scope` must be `ALL_AREAS` or `SELECTED_AREAS`. The `books` module and any locked module cannot be turned off (`400`). Returns `{ ok: true, key, isEnabled, scope }`. An unknown module returns `404` and an empty body returns `400`.

`GET /api/admin/modules/[key]/areas` returns `{ key, scope, areas, selectedAreaIds }`. `areas` lists every AREA level node as `{ id, slug, nameBn, nameEn }`, including disabled ones, and `selectedAreaIds` holds the ids currently selected for this module. `POST /api/admin/modules/[key]/areas` body: `{ areaIds }`, an array of area node ids that replaces the selection. Ids that are not AREA level nodes are dropped. Returns `{ ok: true, key, selectedAreaIds }` with the ids actually stored. An unknown module returns `404` on both.

### Areas


| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/areas` | Admin | Children of an address node, enabled and disabled |
| POST | `/api/admin/areas` | Admin | Create an address node |
| PATCH | `/api/admin/areas/[id]` | Admin | Rename a node or toggle it on or off |
| DELETE | `/api/admin/areas/[id]` | Super Admin, TOTP window | Delete a node, optionally its whole subtree |

`GET /api/admin/areas` query parameters: `parentId` (omit for Divisions), `q` (matches Bangla name, English name or slug among the children), `page` and `perPage` (default 20, max 50). Response: `{ items, total, page, perPage, totalPages, breadcrumb }`. Each item has `id`, `slug`, `nameBn`, `nameEn`, `level`, `isEnabled`, `childrenCount` and `descendantsCount`. `breadcrumb` is the path from the top level down to the current parent, each entry `{ id, nameBn, nameEn, level }`. Unlike the public picker, disabled nodes are included so they can be turned back on. Turning a parent off hides its whole subtree from public pickers, onboarding and the post flow.

`POST /api/admin/areas` body: `{ parentId, level, nameBn, nameEn, slug }`. `nameBn` and `nameEn` are required. Without `parentId` the node is a top level Division. With a parent, the level is the parent's child level (Division, then District, then Upazila, then Area) and a `level` value that disagrees is rejected. `slug` is generated from `nameEn` when omitted and made unique on collision. Success returns `201 { ok: true, id, slug }`. An unknown parent returns `404`; other validation failures return `400` with the reason.

`PATCH /api/admin/areas/[id]` body: `{ isEnabled, nameBn, nameEn }`, any subset, at least one effective change required. Returns `{ ok: true, id, isEnabled, descendants }` where `descendants` is how many nodes sit below this one. An unknown node returns `404`.

`DELETE /api/admin/areas/[id]` takes an optional `force=true` query parameter. Without it, deleting a node that has descendants returns `409 { "error": "Has children", "childrenCount": n }`. With `force=true` the whole subtree is deleted. A non Super Admin admin gets `403` and the attempt is audit logged. Success returns `{ ok: true, deletedCount }`. An unknown node returns `404`.

### Audit log


| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/audit` | Admin | Audit entries, newest first |
| DELETE | `/api/admin/audit` | Super Admin, TOTP window | Delete audit entries older than N days |

`GET /api/admin/audit` query parameters: `page`, `perPage` (default 20, max 50), `kind` and `range`. `kind` filters by action prefix: `area`, `user`, `module`, `donation`, `listing`, `proposal`, `phone`, `mcp_key`, `audit`, `other` (actions matching none of those prefixes) or `all` (default). Any other kind value is used as an action prefix directly. `range` limits entries to the last N days, for example `7`, `30` or `90`, or `all` (default) for no limit. Response: `{ logs, total, page, perPage, totalPages }`. Each log has `id`, `action`, `entityType`, `entityId`, `details`, `createdAt` and `actorName`. `details` is the stored JSON detail object and its shape depends on the action.

`DELETE /api/admin/audit` requires the `olderThanDays` query parameter to be one of `7`, `15`, `30` or `60` (`400` otherwise). It deletes entries older than that many days, writes one `audit.clean` entry recording the cleanup, and returns `{ deleted }`.

### Settings

Settings endpoints need the permission for their segment: `site_settings.basic` for basic copy, colours and logo, `site_settings.technical` for credentials, storage, Telegram and phone verification. A plain `ADMIN` has neither; the Super Admin has both, and a dynamic role can grant either. Reading settings needs no 2FA code. Saving (PATCH, asset upload, cache purge, webhook registration, phone-verification toggle) needs the 15 minute TOTP window.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/settings` | Settings permission | Site settings for the segments the caller may access |
| PATCH | `/api/admin/settings` | Settings permission, TOTP window | Write one site setting |
| GET | `/api/admin/settings/phone-verification` | Technical permission | Whether phone verification is required |
| PATCH | `/api/admin/settings/phone-verification` | Technical permission, TOTP window | Set whether phone verification is required |
| POST | `/api/admin/settings/asset` | Basic permission, TOTP window | Upload the logo or favicon (multipart) |
| POST | `/api/admin/settings/purge` | Settings permission, TOTP window | Purge the site settings cache |
| GET | `/api/admin/settings/storage-providers` | Technical permission | Storage providers, trash, and per-provider usage |
| PUT | `/api/admin/settings/storage-providers` | Technical permission, TOTP window | Save the storage provider list |
| POST | `/api/admin/settings/storage-providers/delete` | Super Admin, TOTP window | Move a storage provider to trash |
| POST | `/api/admin/settings/storage-providers/restore` | Super Admin, TOTP window | Restore a trashed storage provider |
| POST | `/api/admin/settings/storage-providers/purge` | Super Admin, TOTP window | Permanently delete a trashed storage provider |
| POST | `/api/admin/settings/storage-test` | Technical permission | Test a storage provider connection |
| POST | `/api/admin/settings/storage-usage` | Technical permission | Real bucket usage for one provider |
| POST | `/api/admin/settings/telegram-test` | Technical permission | Send a Telegram test message |
| GET | `/api/admin/settings/telegram-webhook-status` | Technical permission | Telegram webhook status |
| POST | `/api/admin/settings/telegram-set-webhook` | Technical permission, TOTP window | Register the Telegram webhook |
| POST | `/api/admin/settings/payment-verify-test` | Technical permission | Test MMS payment verification connection |
| POST | `/api/admin/settings/sms-test` | Technical permission | Send one Relay SMS test message |

`GET /api/admin/settings` returns `{ basic, technical, access }`. `basic` and `technical` are arrays of `{ key, segment, isSecret, value }` covering the allowlisted setting keys for that segment, and `access` is `{ basic, technical }` booleans saying which segments the caller may see and save. A segment without permission comes back as an empty array. Values are strings, numbers, booleans or `null`. Secret values are returned decrypted to a caller with the technical permission (an unset secret comes back as an empty string), so this response must be treated as sensitive. If a stored secret cannot be decrypted, its masked form is returned instead of an empty value.

`PATCH /api/admin/settings` body: `{ segment, key, value }`. `segment` must be the segment the key belongs to (`BASIC` or `TECHNICAL`); an unknown key or a segment mismatch returns `400 { "error": "unknown setting key" }`. The caller needs that segment's permission (`403` otherwise) and an open TOTP window (`403 needTwoFactor` when expired, nothing written). For a non-secret key, `value` must be a string, number or boolean. For a secret key, an empty, `null` or missing `value` leaves the stored secret unchanged and returns `{ ok: true, unchanged: true }`; a non-empty string is encrypted before storage, and a value containing the mask character is rejected with `400`. Text values over their per key length limit return `400` naming the key and the limit. Success returns `{ ok: true }`.

`GET /api/admin/settings/phone-verification` returns `{ required }`. `PATCH /api/admin/settings/phone-verification` body: `{ required }`, a boolean, and returns `{ required }`. When required is on, a saved phone must be verified before it counts as verified; when off, a saved phone works as it is. Both need the technical permission, and the PATCH also needs the TOTP window.

`POST /api/admin/settings/asset` is multipart form data with a `file` field (an image of at most 2 MB) and a `key` field that must be `logo_url` or `favicon_url`. The file is stored on the active storage provider in its original format, the setting is updated to the new URL together with the provider id and size, and the previous stored object is deleted from the provider it was originally stored on. Success returns `201 { ok: true, url, storageKey, providerId, sizeBytes }`. When storage is not configured it returns `503`; a bad key, non-image or oversized file returns `400`; an upload failure returns `500`.

`POST /api/admin/settings/purge` takes no body, clears the in-memory settings cache and expires every public cache tag (settings, home copy, home data, listings, gallery, blog, new books; see `docs/cache.md`), so the next public read comes from the database, and returns `{ ok: true }`.

`GET /api/admin/settings/storage-providers` returns `{ providers, trash, trashDays, isSuperAdmin }`. Each provider has `id`, `label`, `type` (`r2`, `neon`, `s3` or `s3-compatible`), `endpoint`, `region`, `bucket`, `accessKeyId`, `secretAccessKey` (decrypted for the caller, treat as sensitive), `publicBaseUrl`, `capacityGb`, `active`, plus `fileCount` and `usedBytes` tracked in the database. Exactly one live provider is active and receives new uploads; switching active affects only new uploads, and every stored file remembers its provider so deletes always hit the right bucket. Trash entries additionally carry `deletedAt` and `daysLeft`; expired trash (older than 30 days) is purged on load.

`PUT /api/admin/settings/storage-providers` body: `{ providers }`, the whole live list (at most 10). An empty or masked secret keeps the stored secret for that provider id. Removing a saved provider from the list is refused with `400`; deletion goes through the trash flow below. Success returns `{ ok: true, providers }`.

`POST /api/admin/settings/storage-providers/delete` body: `{ id }`. Super Admin only, TOTP window required. The active provider cannot be deleted (`400`); activate another provider first. The entry moves to trash: it receives no new uploads, its files cannot be deleted through it while trashed, and it is permanently purged after 30 days. Success returns `{ ok: true, fileCount }`, the number of recorded files still referencing the provider. `POST .../restore` body `{ id }` brings a trashed entry back (inactive). `POST .../purge` body `{ id }` permanently removes a trashed entry and its credentials; files in that bucket can no longer be deleted from the panel, and their URLs break if the bucket goes away. All three are audit-logged.

`POST /api/admin/settings/storage-test` body is optional: `{}` tests the active provider, `{ providerId }` tests a saved entry, and `{ draft }` tests unsaved editor values (an empty or masked secret in the draft falls back to the stored secret for that id). It writes a small test object to the provider's S3 compatible storage and deletes it again, and returns the result object `{ ok, message }`. A storage problem is reported as `ok: false` with the provider message rather than an HTTP error.

`POST /api/admin/settings/storage-usage` body: `{ providerId }`. It lists the bucket with the provider's credentials (paginated, capped) and returns `{ ok: true, objectCount, totalBytes, truncated }`, the real usage as opposed to the database-tracked approximation. A provider error returns `502`.

`POST /api/admin/settings/telegram-test` takes no body and sends a labelled English test message with sample full information, a detailed area hierarchy, and Accept / Deny / View Product buttons to the configured review chat, or the channel only when no review chat is set. The test buttons change no listing. Success returns `{ ok: true, messageId, description }`. Missing saved token/chat settings return `400`; a Telegram rejection or unreachable API returns `502` with Telegram description in the admin-only error, and the failure is recorded for the settings diagnostics. Localhost View Product buttons are omitted because Telegram can reject a whole message for a non-public inline URL.

`GET /api/admin/settings/telegram-webhook-status` returns `{ ok, configured, config_error, description, url, url_is_public, pending_update_count, last_error_message, default_url, default_url_is_public, last_failure, last_success }`. `ok: false` means status could not be read, which is different from a successfully read empty webhook URL. Pending updates and `last_error_message` mean Telegram callback delivery is failing. `last_failure` and `last_success` are the latest Telegram actions recorded by the site.

`POST /api/admin/settings/telegram-set-webhook` body: `{ url }`, optional. The URL used is the body `url` when given, otherwise the stored webhook URL setting, otherwise the server derived default. The URL must be a public `https://` URL; localhost and private network addresses return bilingual `400` because Telegram servers cannot reach them. The saved webhook secret is sent as `secret_token`; after changing that secret, Save first and press Set webhook again. On success the effective URL is saved back to the setting and the response is `{ ok: true, url, description }`. Telegram rejecting registration returns `502` with its description.

### Payment verification and Relay SMS settings

Internal server libraries: `src/lib/payment-verify.ts` for MMS payment verification and `src/lib/sms.ts` for the Relay-compatible SMS gateway built for `relay.sabbirmms.com`. Both are server-side only; base URLs, paths and bearer keys come from TECHNICAL Site Settings and are never sent to the browser. Payment keys are `payment_verify_enabled`, `payment_verify_base_url`, `payment_verify_path`, `payment_verify_bearer_key`, `payment_verify_pkg` and `payment_verify_note`. `payment_verify_pkg` is the project name sent as `pkg`; blank sends `HatBodol`. `payment_verify_note` is optional extra text that extends the verification note string (appended after the donor name and email when the donor shares their name, sent on its own for anonymous payments, and left empty to send no extra text). Base URL and path joining tolerates hand-pasted values: trailing or missing slashes, duplicate slashes, a schemeless host (read as https), the full endpoint pasted as the base URL with the same path also filled in (the path is not appended twice), a full endpoint as the base with an empty path, or a full URL in the path field with an empty base. A bearer key pasted with its own `Bearer ` prefix is never doubled in the Authorization header. The same joining and bearer normalization apply to the SMS gateway settings. SMS keys are `sms_base_url`, `sms_send_path`, `sms_bulk_path` and `sms_bearer_key`. No endpoint or credential has a prefilled default. Bearer keys are encrypted and shown with eye buttons in Site Settings.

`POST /api/admin/settings/payment-verify-test` takes no body, sends a dummy server-side verification (`{ txnId: "TEST000000", amount: 1, pkg: <configured or "HatBodol"> }`, plus the admin note when configured) using saved settings, and returns `{ ok, reason, message, httpStatus }` for admin diagnostics, so the exact upstream answer and status are visible there even though public messages stay neutral. Raw upstream messages stay inside the admin panel.

`POST /api/admin/settings/sms-test` body: `{ phone }`. It normalizes a Bangladeshi number and sends one real test SMS through the saved single-send endpoint, returning `{ ok, reason, message, messageId, status, httpStatus }` for admin diagnostics. `sendBulkSms(recipients, message)` is implemented server-side for a future promotional campaign; there is no campaign UI or public bulk endpoint yet.


### MCP keys

Deleting and revealing a key need the TOTP window.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/mcp-keys` | Super Admin | List MCP keys, never the plain key |
| POST | `/api/admin/mcp-keys` | Super Admin | Create an MCP key, plain key returned once |
| PATCH | `/api/admin/mcp-keys/[id]` | Super Admin (TOTP window for permission changes) | Rename, change permissions, enable or disable one key |
| DELETE | `/api/admin/mcp-keys/[id]` | Super Admin, TOTP window | Revoke one key |
| POST | `/api/admin/mcp-keys/[id]/reveal` | Super Admin, TOTP window | Re-view a key's plain text |

`GET /api/admin/mcp-keys` returns `{ keys }`, newest first. Each key has `id`, `name`, `keyPrefix`, `isEnabled`, `permissions` (scope array), `lastUsedAt`, `createdAt` and `createdBy` (creator name or `null`).

`POST /api/admin/mcp-keys` body: `{ name, permissions? }`. `name` is required (max 80 characters). `permissions` is an array of effective scopes from the catalogue in `docs/mcp.md` (28 scopes); omitted means the default set (the 12 read scopes on, every serious scope off), an unknown scope returns `400`. `GET` also returns effective scopes: keys created before 13 Dec 2026 automatically include the new read scopes, while new serious scopes stay off until enabled, and a new read scope switched off is stored as an `off:<scope>` marker that never appears in API responses. Success returns `201 { ok: true, id, name, key, keyPrefix, permissions }` where `key` is the plain MCP key, shown at creation.

`PATCH /api/admin/mcp-keys/[id]` body: any of `{ name, permissions, isEnabled }`. Returns `{ ok: true, name, isEnabled, permissions }`. Invalid values return `400`, an unknown id returns `404`. Changing `permissions` needs the TOTP window and returns `403 { needTwoFactor: true }` without it. Changes take effect on the next MCP request and are audit-logged (`mcp_key.rename`, `mcp_key.permissions`, `mcp_key.enable` / `mcp_key.disable`).

`DELETE /api/admin/mcp-keys/[id]` deletes the key so it stops working immediately and returns `{ ok: true }`. An unknown id returns `404`.

`POST /api/admin/mcp-keys/[id]/reveal` takes no body and returns `{ ok: true, key }` with the plain key. An unknown id returns `404`. The reveal is audit logged without the key itself.

### Roles

Role management is Super Admin only and can never be granted by a role. Creating, editing or deleting a role and assigning or unassigning users are sensitive actions and need the TOTP window. Every change is audit logged.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/roles` | Super Admin | List roles and the permission catalogue |
| POST | `/api/admin/roles` | Super Admin, TOTP window | Create a role |
| PATCH | `/api/admin/roles/[id]` | Super Admin, TOTP window | Edit labels and/or permissions |
| DELETE | `/api/admin/roles/[id]` | Super Admin, TOTP window | Delete a role and its assignments |
| GET | `/api/admin/roles/[id]/users` | Super Admin | Users assigned to a role, paginated |
| POST | `/api/admin/roles/[id]/users` | Super Admin, TOTP window | Assign a user to a role |
| DELETE | `/api/admin/roles/[id]/users` | Super Admin, TOTP window | Unassign a user from a role |

`GET /api/admin/roles` returns `{ roles, permissions }`. Each role has `id`, `key`, `labelBn`, `labelEn`, `isSystem`, `permissions` (array of permission keys) and `userCount`. `permissions` is the full catalogue of `{ key, labelBn, labelEn }` for the editor. The grantable keys are the twelve `admin.*` section keys plus `documentation.view`, `site_settings.basic` and `site_settings.technical`.

`POST /api/admin/roles` body: `{ labelBn, labelEn, key, permissions }`. Both labels are required (max 60 characters). `key` is optional and defaults to a slug of `labelEn`; it must start with a letter and use lowercase letters, digits, `-` or `_`. `permissions` is an array of catalogue keys. Success returns `201 { ok: true, id, key }`. A duplicate key returns `409`; an unknown permission key returns `400`.

`PATCH /api/admin/roles/[id]` body: any of `{ labelBn, labelEn, permissions }`. A provided `permissions` array replaces the whole permission set. Returns `{ ok: true }`, or `404` for an unknown role.

`DELETE /api/admin/roles/[id]` deletes the role and every assignment. The system Moderator role cannot be deleted and returns `400`. Unknown role returns `404`.

`GET /api/admin/roles/[id]/users` accepts `page` and `perPage` and returns `{ items, total, page, perPage, totalPages }`; each item has `id`, `name`, `email`, `role` and `assignedAt`. `POST` and `DELETE` on the same path take a `{ userId }` body and return `{ ok: true }`; an unknown role or user returns `404`, a missing `userId` returns `400`.

### Docs

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/docs` | Documentation permission | The API reference, split into sections |

Only the Super Admin, or a dynamic role granting `documentation.view`, can call this endpoint; a plain `ADMIN` gets `403`. It serves only this API reference, never plan or setup documents. Response: `{ title, sections }` where each section is `{ id, title, html }`, split on the reference's `##` headings and rendered to safe HTML server side. A missing reference file returns `500`.

## MCP Tools

The MCP (Model Context Protocol) endpoint is `/api/mcp` over Streamable HTTP. `POST` carries MCP requests; `GET` and `DELETE` are handled by the same transport for the event stream and session close. The server is stateless, so every request is independent.

Authentication is by MCP key, created by a Super Admin through the MCP keys endpoints above. Send the key either as a query parameter, `/api/mcp?key=<key>`, or as a header, `Authorization: Bearer <key>`. A missing, unknown or disabled key returns `401` before any MCP work runs. Each key only sees the tools its permission scopes allow; unpermitted tools are not registered for that key and never appear in its tool list, and a key with every scope off gets an empty tool list. Tool results are returned as MCP text content holding a JSON string. A tool failure returns text content starting with `Error:` and the MCP `isError` flag set, rather than an HTTP error code. Every list tool takes `page` and `perPage` (1 to 100) and returns `items`, `total`, `page`, `perPage` and `totalPages`. Mutations are audit logged under the key's name in `details.mcpKey`, with the same validation, seller and reporter notifications, and Telegram side effects as the admin panel.

### Permission scopes and defaults

| Scope | Default | Tools |
| --- | --- | --- |
| `listings.read` | ON | `listings_list`, `listing_get`, `listings_stats` |
| `listings.review` | OFF | `listing_approve`, `listing_reject`, `listing_bulk_approve` |
| `listings.manage` | OFF | `listing_hide`, `listing_reactivate` |
| `listings.delete` | OFF | `listing_delete` |
| `blog.read` | ON | `blog_post_list` |
| `blog.create` | OFF | `blog_post_create` |
| `blog.publish` | OFF | `blog_post_publish` |
| `blog.update` | OFF | `blog_post_update` |
| `blog.delete` | OFF | `blog_post_delete` |
| `gallery.read` | ON | `gallery_list` |
| `gallery.write` | OFF | `gallery_create`, `gallery_update` |
| `gallery.delete` | OFF | `gallery_delete` |
| `locations.read` | ON | `locations_list` |
| `locations.write` | OFF | `location_create`, `location_update`, `location_toggle` |
| `locations.delete` | OFF | `location_delete` |
| `users.read` | ON | `users_list`, `user_get` |
| `reports.read` | ON | `reports_list` |
| `reports.manage` | OFF | `report_resolve` |
| `donations.read` | ON | `donations_list` |
| `modules.read` | ON | `modules_list` |
| `modules.manage` | OFF | `module_toggle` |
| `categories.read` | ON | `categories_list` |
| `categories.write` | OFF | `category_create`, `category_update` |
| `settings.read` | ON | `site_settings_get` |
| `settings.write` | OFF | `site_settings_update` |
| `push.broadcast` | OFF | `push_broadcast` |
| `stats.read` | ON | `dashboard_stats` |
| `audit.read` | ON | `audit_log_list` |

Read scopes are ON by default for every key. Serious scopes
(write, review, manage, create, publish, update, toggle,
broadcast, delete) are OFF by default; a Super Admin switches
them on per key in Admin > MCP Keys when needed. A brand new key
therefore starts with exactly the 12 read scopes and 15 read
tools, and nothing that changes data.

Existing keys: the read scopes added on 13 Dec 2026 are
implicit-on, so a key created before then gains the new read
tools automatically with no admin action, while every new
serious scope stays off until explicitly enabled. Scopes a key
already had stored are respected exactly, including the older
`locations.read` and `blog.read` switches and any serious scope
that was already on. Switching a new read scope off in the edit
modal stores an explicit `off:<scope>` marker in the same
permissions column, so it stays off; the admin UI and audit log
always show effective scopes, never the markers.

Tools outside a key's scopes are not registered for that key, so
they never appear in its tool list. A key with every scope off
answers `tools/list` with an empty list. Every list tool is
paginated with `page` and `perPage` and returns `total` and
`totalPages` alongside `items`. Every mutation is audit-logged
with the key name in `details.mcpKey`.

Read tools are admin views: `users_list`, `user_get` and
`listing_get` include seller and user email and phone, the same
as the admin panel. Treat a read key as sensitive even though it
cannot change anything. There is deliberately no tool to change
a user role, ban or suspend a user, verify a donation, or read
or write TECHNICAL settings or any credential.

### All tools

| Tool | Scope | What it does |
| --- | --- | --- |
| `listings_list` | `listings.read` | Listings in any status (`ACTIVE`, `REVIEW`, `RESERVED`, `SOLD`, `ASSUMED_SOLD`, `EXPIRED`, `HIDDEN`, `REJECTED`, `all`), search, area, module, category and seller filters, paginated |
| `listing_get` | `listings.read` | Full detail by id or slug: description, images, area chain, seller contact, counts |
| `listings_stats` | `listings.read` | Counts by status and module, created last 24h, 7d and 30d |
| `listing_approve` | `listings.review` | Approve a `REVIEW` listing; seller notified, Telegram message updated, channel post when enabled |
| `listing_reject` | `listings.review` | Reject a `REVIEW` listing with an optional reason; seller notified, Telegram updated |
| `listing_bulk_approve` | `listings.review` | Approve up to 50 `REVIEW` listings by id; non-review ids are skipped and reported |
| `listing_hide` | `listings.manage` | Hide a listing (`HIDDEN`, leaves the public feed) |
| `listing_reactivate` | `listings.manage` | Reactivate a `HIDDEN` listing back to `ACTIVE` |
| `listing_delete` | `listings.delete` | Permanently delete a listing and its image files from their original providers |
| `blog_post_list` | `blog.read` | Blog posts by status (`published`, `draft`, `all`), paginated; `limit` kept as a `perPage` alias |
| `blog_post_create` | `blog.create` | Create a post from Tiptap JSON, draft by default; direct publish also needs `blog.publish` |
| `blog_post_publish` | `blog.publish` | Publish or unpublish by slug |
| `blog_post_update` | `blog.update` | Edit fields by slug or id, stable slug unless `newSlug`; `status: DRAFT` unpublishes, `PUBLISHED` also needs `blog.publish` |
| `blog_post_delete` | `blog.delete` | Delete a post and its cover image file |
| `gallery_list` | `gallery.read` | Gallery photos and videos, visible and hidden, manual order, paginated |
| `gallery_create` | `gallery.write` | Add a photo by URL or a YouTube video, title and BN/EN description (Tiptap JSON or plain text) |
| `gallery_update` | `gallery.write` | Edit, show or hide (`isPublished`), set `sortOrder`, or move up/down |
| `gallery_delete` | `gallery.delete` | Delete an item and its photo file |
| `locations_list` | `locations.read` | Divisions, or one node's children, paginated |
| `location_create` | `locations.write` | Create a location under a parent slug |
| `location_update` | `locations.write` | Rename and/or toggle a location by slug |
| `location_toggle` | `locations.write` | Enable or disable a location by slug |
| `location_delete` | `locations.delete` | Delete a location, optionally its whole subtree with `force` |
| `users_list` | `users.read` | Users with search, role, phone, phone-verified and suspended filters, paginated |
| `user_get` | `users.read` | One user by id or email with counts; read only |
| `reports_list` | `reports.read` | Reports by status and priority, paginated, with open count |
| `report_resolve` | `reports.manage` | Resolve as `ACTION_TAKEN` or `DISMISSED` (reporter notified), or `ESCALATED` |
| `donations_list` | `donations.read` | Donations with search and status filter, paginated, plus verified 7 and 30 day totals |
| `modules_list` | `modules.read` | Module flags, lock state, scope and area counts, paginated |
| `module_toggle` | `modules.manage` | Turn a module on or off (books locked on), optional area scope |
| `categories_list` | `categories.read` | All categories with active listing counts, paginated |
| `category_create` | `categories.write` | Create a category; key auto-made from the English label when omitted |
| `category_update` | `categories.write` | Edit labels, order and enabled state by key or id; the key never changes |
| `site_settings_get` | `settings.read` | BASIC settings only, never credentials or TECHNICAL settings |
| `site_settings_update` | `settings.write` | Update BASIC settings, validated, audit-logged, cache purged |
| `push_broadcast` | `push.broadcast` | Push notification to every device through the `all_users` topic |
| `dashboard_stats` | `stats.read` | Dashboard numbers for 7 or 30 days, sales by day, top areas, recent activity |
| `audit_log_list` | `audit.read` | Audit entries by kind prefix, range and search, paginated |

### Location tools

The location hierarchy is Division, District, Upazila, Area. Areas are created manually; there is no level below Area in the MCP tools.

`locations_list` without `parentSlug` lists the Divisions. With `parentSlug` it lists that node's children. Unless `includeDisabled` is true, only effectively enabled nodes are returned, so a disabled parent hides its children. Returns the paginated envelope with `locations` as the item list name in place of `items`, each location `{ id, slug, nameBn, nameEn, level, isEnabled, effectivelyEnabled, childrenCount, descendantsCount }`. An unknown `parentSlug` is a tool error.

`location_create` creates a node under the parent named by `parentSlug`, or a top level Division when `parentSlug` is omitted. The level is the parent's child level; `level` may be given (`DIVISION`, `DISTRICT`, `UPAZILA` or `AREA`) but must agree with that. `slug` is generated from `nameEn` when omitted and made unique on collision. Returns `{ ok: true, id, slug, level }`. Missing names, an unknown parent or a level mismatch are tool errors, under the same validation as `POST /api/admin/areas`.

`location_update` renames the node named by `slug` and/or sets `isEnabled`. Turning a parent off hides it and all its descendants from public pickers, onboarding and the post flow until it is turned back on. Returns `{ ok: true, slug, nameBn, nameEn, id, isEnabled, descendants }`, where `nameBn` and `nameEn` are the names as they were before the update and `descendants` is how many nodes sit below this one. An unknown slug, or a call with nothing to change, is a tool error.

`location_toggle` is `location_update` with only `isEnabled`, kept as its own tool. Returns `{ ok: true, slug, id, isEnabled, descendants }`.

`location_delete` deletes the node named by `slug`. When the node has descendants and `force` is not true, it refuses with a tool error reporting how many child locations block the delete. With `force: true` the whole subtree is deleted. Returns `{ ok: true, slug, deletedCount }`. Note this tool has no TOTP or Super Admin check of its own; holding a valid MCP key with `locations.delete` is the only gate, unlike the REST area delete. The same applies to every MCP mutation: the scope on the key is the gate.

### Blog and gallery tools

`blog_post_list` returns the paginated envelope with blog cards in both `items` and `posts`, newest first. Drafts are only included when `status` is `draft` or `all`. `limit` is kept as an alias for `perPage`.

`blog_post_create` rules match the admin blog API: `titleBn`, `excerpt`, `category` and a Tiptap JSON `content` document are required, with the same field length limits and at most 10 tags. `coverImageUrl` is kept only when it starts with `http://` or `https://`. `slug` is generated from the title when omitted and made unique automatically. `status` is `DRAFT` (default) or `PUBLISHED`; creating directly as published also needs `blog.publish`. The author recorded is the first Super Admin user; if none exists yet, the tool errors. Returns `{ ok: true, post }`.

`blog_post_publish` publishes by slug when `publish` is true (setting `publishedAt` on first publish) and returns the post to `DRAFT` when false. Already in the target state returns `{ ok: true, already: true, post }`.

`blog_post_update` edits only the fields given and keeps the slug stable unless `newSlug` is given. `status: DRAFT` unpublishes under `blog.update` alone; `status: PUBLISHED` also needs `blog.publish`. A replaced cover file is deleted from its original storage provider. `blog_post_delete` deletes the post and its cover file.

`gallery_create` and `gallery_update` accept a photo by public URL or a YouTube video link only, with Bangla and English titles and descriptions as Tiptap JSON or plain text. `gallery_update` also handles visibility (`isPublished`), `sortOrder` and `move` up or down. `gallery_delete` removes the item and its photo file.

### Listing, user, report, donation, module and category tools

`listing_approve`, `listing_reject` and `listing_bulk_approve` only act on `REVIEW` listings and run the admin review side effects: seller notification, Telegram review message update, and a Telegram channel post on approve when channel posting is enabled. `listing_hide` moves any listing to `HIDDEN`; `listing_reactivate` only returns a `HIDDEN` listing to `ACTIVE`. `listing_delete` uses the shared delete service, so uploaded image files are removed from their original storage providers and failures are reported in the result.

`users_list` and `user_get` are read only admin views and include email and phone. There is no MCP tool to change a role, ban or suspend a user. `report_resolve` notifies the reporter when a report is closed. `donations_list` is read only and includes verified totals for the last 7 and 30 days. `module_toggle` refuses to turn books or any locked module off. `category_update` never changes a category key.

### Settings, push, stats and audit tools

`site_settings_get` and `site_settings_update` only ever touch BASIC settings. TECHNICAL keys and credential-shaped keys are refused by name, unknown keys are reported in `rejectedKeys` on read and rejected on write, values are validated like the admin settings panel (length limits, social https URLs, meetup points, colours, contact email), writes are audit-logged per key and the settings cache is purged.

`push_broadcast` validates like the admin broadcast card and sends to the `all_users` topic; it errors clearly when Firebase server push is not configured. `dashboard_stats` returns the admin dashboard numbers for 7 or 30 days. `audit_log_list` filters by action kind prefix, day range and action search text.

## Webhooks and Cron

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/telegram/webhook` | Webhook secret, when configured | Telegram Accept and Deny button callbacks |
| GET | `/api/cron/expire-reservations` | Cron secret | Expire reservations older than 72 hours (hourly) |
| GET | `/api/cron/cleanup` | Cron secret | Garbage cleanup: stale push tokens, old sold images, orphan uploads, personal notifications past retention read or unread, expired login sessions (daily) |
| GET, POST | `/api/auth/[...nextauth]` | NextAuth | Sign-in, callback and session handling |

### Telegram webhook

`POST /api/telegram/webhook` receives Telegram updates. When a webhook secret is configured in site settings, the request must carry it either as the `secret` query parameter or as the `X-Telegram-Bot-Api-Secret-Token` header; a mismatch returns `401 { "error": "Unauthorized" }`. When no secret is configured, no verification is performed. Invalid JSON returns `400`.

Only callback queries with data of the form `approve:<listingId>` or `decline:<listingId>` do anything. Accept moves a listing that is still in `REVIEW` to `ACTIVE`, Deny moves it to `REJECTED` with the review note `Denied from Telegram`; the seller is notified, the decision is audit logged, the Telegram message is edited (photo caption or text) to show the outcome with the same full information and no buttons, and an accepted listing is also posted to the Telegram channel. The response is `{ ok: true, status }` with status `ACTIVE` or `REJECTED`. The special listing id `test`, sent by the settings test message, only edits the test message and returns `{ ok: true, test: true }` without touching any listing. Every other update, including unknown commands, an unknown listing, or a listing whose decision was already taken, is answered to Telegram in English and returns `{ ok: true }` with no change. The review message itself is a cover-photo banner with a full-information caption when a public HTTPS cover exists, otherwise a text message; it carries the detailed area hierarchy, category, module, condition, seller name (admin chat only, never the public channel), posted time, photo count, video presence and a truncated description, with Accept / Deny buttons and View Product / Watch Video link buttons when those links exist.

### Cron

Both cron routes require the header `Authorization: Bearer <CRON_SECRET>` (`CRON_SECRET` is env only). A missing secret configuration, or a header that does not match, returns `401 { "error": "Unauthorized" }`. Schedules live in `vercel.json`; Vercel Cron sends the Bearer header automatically when `CRON_SECRET` is set in Vercel. Any external scheduler can call the same URLs with the same header instead. Both jobs are idempotent: running one twice, or two runs at once, does not double-apply.

| Job | Schedule (UTC) | What it does | Manual trigger |
| --- | --- | --- | --- |
| `GET /api/cron/expire-reservations` | `0 * * * *` (hourly) | Reservations past 72 hours with no action become `ASSUMED_SOLD` (stamped `assumedSoldAt`), seller notified once, returns `{ ok: true, moved }`. Never auto-reactivates; the seller can reactivate an assumed-sold listing within 7 days. | Call the URL with the Bearer header |
| `GET /api/cron/cleanup` | `0 3 * * *` (daily 03:00) | Deletes push tokens not seen for `cleanup_push_token_stale_days` (default 90, batch 200, unsubscribed from `all_users` first), uploaded images of SOLD / ASSUMED_SOLD listings past `cleanup_sold_image_days` (default 30, batch 50; Drive rows only, storage failure keeps the row for retry), personal notifications older than `cleanup_notification_read_days` (Site Settings TECHNICAL, default 90, range 0 to 365 with 0 turning it off, batch 500; read AND unread alike, the setting key and the `notificationReadDays` / `readNotificationsDeleted` result and audit fields keep their existing names and shape; system notices are a separate model, never auto-deleted by cleanup, expiry only hides them from users and they stay in history), expired login sessions (`Session` rows whose `expires` is in the past, oldest first, batch 500, counted as `expiredSessionsDeleted` in the result and the `cleanup.run` audit details; live sessions are never touched, and there is no admin setting for this because an expired session can no longer sign anyone in), resolved or dismissed reports (`ACTION_TAKEN` / `DISMISSED`) whose `resolvedAt` is older than `cleanup_report_resolved_days` (Site Settings TECHNICAL, default 90, range 0 to 365 with 0 turning it off, batch 500, counted as `resolvedReportsDeleted`; open and escalated reports are never auto-deleted), and orphan uploads: `StoredFile` rows still `PENDING` past `cleanup_orphan_upload_hours` (Site Settings TECHNICAL, default 24, range 0 to 720, 0 turns orphan cleanup off; batch 100). Uploads stay immediate on select and start `PENDING` with the uploader recorded; saving a listing (create or resubmit), a blog post (cover and inline content images), a gallery item, or the logo/favicon marks them `ATTACHED` with the entity type and id. Before an orphan is deleted from its original storage provider, the run double-checks the file URL and key against listing images, blog cover and content, gallery photo and descriptions, and every site setting value; a referenced file is marked `ATTACHED` instead of deleted and counted in `orphanUploadsRescued`. Rows from before orphan tracking default to `ATTACHED`, so old files are never mass-deleted, and Drive-link images have no `StoredFile` row and are untouched. A trashed or unconfigured provider keeps the pending row for a later retry, counted in `orphanUploadFailures`. Listing records stay. Audit-logged as `cleanup.run`. Returns counts. | Site Settings > Cleanup, Run cleanup now (`POST /api/admin/cleanup/run`, `site_settings.technical` + TOTP window), or call the URL with the Bearer header |

There are no other scheduled jobs. Two related cleanups are not cron: expired storage-provider trash (30 days) is purged opportunistically when an admin opens Site Settings storage providers, and old audit entries are removed only by the admin Clean History action. Payment verification and Relay SMS are outbound calls from our server only; neither sends webhooks or callbacks to this site. The only inbound webhook is Telegram above.

### NextAuth handler

`GET` and `POST /api/auth/[...nextauth]` are the NextAuth (Auth.js) handler. All sign-in flow paths live under `/api/auth/`, including the Google provider sign-in and callback and the session endpoint the client uses. Sign-in is Google only; there is no password or email link provider. The TOTP endpoints documented under User APIs sit alongside it at `/api/auth/totp/...` and are separate route handlers, not part of NextAuth.


`GET /api/home-stats` returns real database counts only: `{ activeListings, students, areas, completedExchanges }`. Areas count only effectively enabled AREA nodes. The home page hides the stats band when every count is zero.

`GET /api/site-info` returns `{ contactEmail, analyticsEnabled, performanceEnabled }`. `contactEmail` comes from the BASIC `contact_email` Site Setting, or `null` when unset. The two booleans come from the TECHNICAL `analytics_enabled` and `performance_enabled` settings and default to `true`. The footer and about section hide the email row when it is null.

`GET /api/analytics/context` is signed-in only and returns non-personal Analytics user-property context: `role`, `language`, `theme`, `homeAreaSlug`, `phoneVerified`, `accountCreatedAt` and `onboardingDone`. It never returns name, email, phone or address.

## Tutor module

Module flag `tutors` (default OFF; Books stays locked ON). When
OFF, every tutor page is gated and every tutor API below returns
404. Admin endpoints stay available so packages and verification
can be prepared before launch. There is no reviews feature.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/tutors` | Public | ACTIVE unexpired tutors; subject/class/area/online/available/salaryMax/salaryMinAbove/q filters, sort, pagination. Phone only when the tutor made it public |
| GET | `/api/tutors/[id]` | Public/owner | Tutor detail; phone revealed when public, to the owner, or after an accepted contact request/application |
| GET, PUT | `/api/tutors/me` | User | My tutor dashboard / create or update profile (note max 200 chars, no phone in note) |
| POST | `/api/tutors/me/verification` | User | 1-2 verification documents, multipart `file`/`file2` uploads or `driveUrl`/`driveUrl2` public Drive links (one kind per document); stored AES-encrypted in DB, admin-only, deleted on decision |
| POST | `/api/tutors/me/pay` | User | Claim a free (price 0) package once, or pay a package with TrxID + amount verified server-side only; activates or extends expiry |
| POST | `/api/tutors/[id]/contact` | User | Guardian contact request; acceptance reveals both phones |
| PATCH | `/api/tutors/contact-requests/[id]` | Tutor | Accept/decline a contact request |
| PATCH | `/api/tutors/applications/[id]` | Guardian | Accept/reject a tutor application |
| GET, POST | `/api/guardian-requests` | Public / User | Approved tutor-wanted posts / create a post (status REVIEW, 30-day expiry) |
| GET, PATCH | `/api/guardian-requests/[id]` | Public/owner | Post detail with matching tutors for the owner; owner edit/resubmit/close/reopen (edit returns to REVIEW) |
| POST | `/api/guardian-requests/[id]/apply` | Active tutor | Apply to a post; acceptance reveals both phones |
| GET | `/api/guardian-requests/me` | User | My posts, applications, matching tutors |
| GET | `/api/admin/tutors?tab=` | `admin.tutors` | Pending verification, all tutors, guardian review, tutor reports, packages, counts |
| PATCH | `/api/admin/tutors/[id]` | `admin.tutors` | verify_approve / verify_reject (reason) / suspend / reactivate / remove / grant_free (package or valid-until) |
| GET | `/api/admin/tutors/[id]/document?slot=1\|2` | `admin.tutors` | Decrypted verification document image, or JSON `{ kind: "drive", url }` for a Drive document; no-store, audit-logged |
| PATCH | `/api/admin/tutors/guardian/[id]` | `admin.tutors` | Approve/reject guardian post with reason |
| PATCH | `/api/admin/tutors/reports/[id]` | `admin.tutors` | Resolve / dismiss / suspend tutor from a report |
| GET, POST | `/api/admin/tutors/packages` | `admin.tutors` | Fee packages list/create (name BN/EN, days, price, active, sort) |
| PATCH, DELETE | `/api/admin/tutors/packages/[id]` | `admin.tutors` | Fee package update/delete |
| POST | `/api/admin/tutors/grant` | `admin.tutors` | Free access for any user by package or custom valid-until date; applies on profile creation if needed |

Matching scores subject (50), class (30) and area/online (20).
New matches notify both sides in-app and by push through
`notifyUser`, respecting preferences. Telegram admin buttons:
`tutor_approve:<id>`, `tutor_deny:<id>`, `guardian_approve:<id>`,
`guardian_deny:<id>`, `tutor_suspend:<id>` on the same webhook.
Rate limits: `rate_limit_tutor_user_per_hour` (30) and
`rate_limit_tutor_ip_per_hour` (90). See docs/tutors.md.
