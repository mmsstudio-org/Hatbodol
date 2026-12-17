# হাতবদল — সম্পূর্ণ অডিট রিপোর্ট (বাংলা সারসংক্ষেপ)

**প্রজেক্ট:** HatBadal
**তারিখ:** ১৪ ডিসেম্বর ২০২৬
**স্ট্যাটাস:** রিপোর্ট فقط — কোনো কোড এখনো পরিবর্তন করা হয়নি
**ইংরেজি বিস্তারিত রিপোর্ট:** `docs/audit-report-2026-12-14.md`

> **গুরুত্বপূর্ণ:** এই বাংলা ডকুমেন্টে কেবল সমস্যা ও সমাধানের পরিকল্পনা বলা হয়েছে। আপনার নির্দেশ অনুযায়ী **কোনো ফিচার বাদ দেওয়া হবে না** — বিশেষ করে MCP-এর `?key=` কোয়েরি প্যারামিটার আগের মতোই থাকবে, শুধু তার সঙ্গে নিরাপত্তা (expiry, rotation) যোগ হবে।

---

## ১. এক নজরে

| স্তর | সংখ্যা | মানে |
|---|---|---|
| **ক্রিটিক্যাল** | ২ | এখনই ঠিক করা দরকার; সরাসরি ক্ষতি হতে পারে |
| **হাই** | ৬ | দ্রুত ঠিক করা দরকার; প্রোডাকশনে ঝুঁকি |
| **মিডিয়াম** | ১১ | নির্দিষ্ট পরিস্থিতিতে সমস্যা; পরিকল্পিতভাবে ঠিক করা যায় |
| **লো / ইনফো** | ৮ | উন্নতি ও ভবিষ্যতের সুরক্ষা |

**সবচেয়ে জরুরি ৩টি বিষয়**

1. **Telegram webhook**-এ গোপন কোড (secret) খালি থাকলে যে কেউ লিস্টিং approve/reject করতে পারে।
2. **লিস্টিংয়ের ছবি** কোথা থেকে এসেছে সেটা সার্ভার নিজে যাচাই করে না — ফলে অন্য ব্যবহারকারীর ফাইল মুছে যাওয়ার ঝুঁকি আছে।
3. **TypeScript check fail** করছে (৬টি error), আর lint-ও fail করে — তাই автоматически কোনো ভুল ধরা পড়ছে না।

**আপনার নির্দেশ অনুযায়ী যা অপরিবর্তিত থাকবে**

- MCP-এর `?key=` দিয়ে সংযোগ করার সুবিধা — থাকবে।
- Google Drive ছবি, আপলোড করা ছবি, Telegram approve/decline, MCP-এর সব টুল — সব ফিচার থাকবে।
- TOTP সেটআপের বর্তমান পদ্ধতি — থাকবে; শুধু backup code ও account থেকে বন্ধ করার অপশন যোগ হবে।

---

## ২. আপনি যে বিষয়গুলো বুঝতে চেয়েছেন — সহজ বাংলায়

### ২.১ “First user Super Admin race prone” মানে কী?

এখন কোডটি প্রথম লগইন করা ব্যবহারকারীকে Super Admin বানায় এভাবে:

> “ডাটাবেসে ব্যবহারকারী সংখ্যা ১ হলে তাকে Super Admin বানাও।”

সমস্যা হলো — যদি **দুইজন প্রায় একই সময়ে প্রথম লগইন** করেন, দুজনেই হয়তো “সংখ্যা ১” দেখতে পারেন। তখন **দুজনই Super Admin** হয়ে যেতে পারেন, অথবা কেউ-ই না। এটাকে বলে “race condition”।

**কী করব:** প্রথম Super Admin কে হবেন সেটা স্পষ্টভাবে সেট করা হবে (seed বা একবারের জন্য নির্দিষ্ট করা), সংখ্যা গুনে অনুমান করা হবে না। এতে ভুল করে কেউ admin হয়ে যাওয়ার সুযোগ বন্ধ হবে।

### ২.২ “Rate limiting trusts first X-Forwarded-For — spoofable” মানে কী?

সার্ভার cliente-এর IP ঠিকানা বোঝার জন্য `X-Forwarded-For` হেডার পড়ে, আর সেটার **প্রথম** অংশকে বিশ্বাস করে। কিন্তু এই হেডার ক্লায়েন্ট নিজেই বানাতে পারে। যে কেউ প্রতিবার আলাদা IP লিখে পাঠালে **rate limit সহজে bypass** করা যায়।

**কী করব:** বিশ্বস্ত প্রক্সি/হোস্টিং থেকে আসা সঠিক IP ব্যবহার করা হবে (প্রথম হেডার নয়)। সংবেদনশীল কাজে (login, OTP, report, upload) ডাটাবেস সমস্যা হলেও limit **fail closed** হবে — অর্থাৎ সন্দেহ হলে অনুরোধ আটকাবে, ছেড়ে দেবে না।

### ২.৩ “No CSP / security headers” মানে কী?

CSP (Content-Security-Policy) হলো ব্রাউজারকে দেওয়া একটি নিয়মের তালিকা — “এই সাইটে কোন script, কোন ছবি, কোন iframe লোড হতে পারবে”। এখন এই নিয়ম নেই। ফলে ভবিষ্যতে কোনো ফাঁক দিয়ে ক্ষতিকর কোড ঢুকে গেলে ব্রাউজার তাকে আটকাবে না। এছাড়া `X-Frame-Options` না থাকায় অন্য সাইটে admin প্যানেল iframe-এ দেখানো (clickjacking) সম্ভব।

**কী করব:** `next.config.ts`-এ নিরাপত্তা হেডার যোগ করা হবে — CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS। **এটি নতুন ফিচার নয়, শুধু সুরক্ষা।** প্রথমে “report-only” মোডে চালিয়ে দেখব কোনো বৈধ ফিচার (Firebase, Google, Tiptap) ভাঙছে কি না, তারপর কঠোর করব।

### ২.৪ “Listing/storage client-controlled” মানে কী? (ক্রিটিক্যাল)

লিস্টিং তৈরির সময় ব্রাউজার পাঠায় — “এই ছবিটি এই `storageKey`-এর, এই `providerId`-এর।” সার্ভার সেটা **যাচাই না করেই** ডাটাবেসে লিখে রাখে। পরে লিস্টিং delete হলে বা sold cleanup-এ সার্ভার সেই key দিয়ে ফাইল মুছে ফেলে।

সমস্যা: কোনো দুষ্ট ব্যবহারকারী **অন্যের ফাইলের key** বসিয়ে দিতে পারে। পরে তার লিস্টিং delete হলে **অন্যের ফাইল মুছে যাবে**। এটাই “cross-tenant data loss”।

**কী করব:** ছবির মালিকানা সার্ভার নিজে যাচাই করবে — `StoredFile` টেবিলে যে key আছে, সেটা **ওই ব্যবহারকারীর নিজের** এবং এখনো PENDING কিনা। মিললে সার্ভার নিজেই URL/provider/size বসাবে; ক্লায়েন্টের দেওয়া মান বিশ্বাস করবে না। Drive লিংক ও আপলোড — দুটোই আগের মতো কাজ করবে।

### ২.৫ “Telegram webhook unauthenticated when secret empty” মানে কী? (ক্রিটিক্যাল)

Telegram বাটন চাপলে Telegram আমাদের সার্ভারে একটি request পাঠায়। এখন কোড বলে — “যদি secret সেট করা থাকে তবেই যাচাই করো; না থাকে তো সরাসরি ঢুকতে দাও।” ডিফল্টে secret খালি থাকে, তাই **যে কেউ** ওই endpoint-এ নিজের ইচ্ছামতো `approve:<listingId>` পাঠিয়ে লিস্টিং approve করতে পারে।

**কী করব:** secret খালি থাকলে request **আটকে দেওয়া হবে** (fail closed)। শুধু `X-Telegram-Bot-Api-Secret-Token` হেডার গ্রহণ করা হবে, URL-এর `?secret=` বাদ যাবে (এটি MCP-এর মতো ফিচার নয়, শুধু নিরাপত্তা)। Telegram-এর approve/decline ফিচার আগের মতোই থাকবে।

---

## ৩. ২৬টি সমস্যা — বাংলা সারসংক্ষেপ

| আইডি | স্তর | জায়গা | সমস্যা (সহজ ভাষায়) | কী করব |
|---|---|---|---|---|
| SEC-01 | ক্রিটিক্যাল | Telegram webhook | secret খালি থাকলে যে কেউ listing approve/reject করতে পারে | secret বাধ্যতামূলক; খালি হলে আটকাবে; শুধু হেডার দিয়ে যাচাই |
| SEC-02 | ক্রিটিক্যাল | Listing + Storage | ছবির মালিকানা যাচাই না; অন্যের ফাইল মুছে যেতে পারে | সার্ভার নিজে `StoredFile` থেকে মালিকানা যাচাই করবে |
| SEC-03 | হাই | MCP | `?key=` URL-এ থাকায় লগ/ইতিহাসে key leak হতে পারে | **`?key=` থাকবে**; সঙ্গে expiry, rotation, log redaction |
| SEC-04 | হাই | Config | CSP ও security header নেই | হেডার যোগ; আগে report-only, পরে enforce |
| SEC-05 | হাই | Rate limit | IP হেডার জাল করা যায়; DB fail হলে limit খুলে যায় | বিশ্বস্ত IP; সংবেদনশীল কাজে fail closed; atomic counter |
| SEC-06 | হাই | Auth | প্রথম দুইজন একসাথে Super Admin হয়ে যেতে পারে | নির্দিষ্ট seed/flag দিয়ে একজনের বেশি নয় |
| SEC-07 | হাই | Build | `typecheck`-এ ৬টি error | Prisma JSON type ঠিক করা; cast সরানো |
| SEC-08 | হাই | Ops | কোনো test/CI নেই | GitHub Actions: typecheck → lint → test → build |
| SEC-09 | মিডিয়াম | Reports | যেকোনো ID আছে কি নেই বোঝা যায় | শুধু দৃশ্যমান listing/user; একই response |
| SEC-10 | মিডিয়াম | Admin | phone verify-তে TOTP ধাপ নেই, delete-এ আছে | দুইটাতেই TOTP window বাধ্যতামূলক |
| SEC-11 | মিডিয়াম | Proposals | seller suspend বা module বন্ধ থাকলেও proposal যায় | seller ও module অবস্থা যাচাই |
| SEC-12 | মিডিয়াম | Proposals | offer price-এর কোনো সর্বোচ্চ সীমা নেই | সংখ্যা, সীমা ও DB constraint |
| SEC-13 | মিডিয়াম | Storage | অন্য ব্যবহারকারীর PENDING ফাইল attach করা যায় | `uploadedById` যাচাই |
| SEC-14 | মিডিয়াম | API | mutation-এ Origin/content-type যাচাই নেই | shared guard যোগ |
| SEC-15 | মিডিয়াম | Uploads | `kind`-এর অনুমতি নেই; MIME বিশ্বাস করা হয় | kind অনুযায়ী permission; magic-byte; SVG বন্ধ |
| SEC-16 | মিডিয়াম | UI | modal-এ dialog/focus trap/scroll lock নেই | shared `<Modal>` component |
| SEC-17 | মিডিয়াম | UI | কিছু ছবিতে `alt` নেই; `target=_blank`-এ `rel` নেই | সব ঠিক করা + lint rule |
| SEC-18 | মিডিয়াম | Lint | `!-template/`-এর কারণে lint fail | ESLint ignore-এ যোগ |
| SEC-19 | লো | UI | ১৩৪টি button-এ `type` নেই; list-এ `key={i}` | `type="button"` ডিফল্ট; stable key |
| SEC-20 | লো | Images | non-Drive ছবি raw `<img>` | host সীমিত; onError fallback |
| SEC-21 | লো | Cache | experimental cache flag | version pin + cache test |
| SEC-22 | লো | Data | delete policy স্পষ্ট নয়; account delete আটকে যায় | relation policy + anonymisation |
| SEC-23 | লো | Privacy | URL-এ secret/key লগে যেতে পারে | log redaction |
| SEC-24 | লো | Config | `ENCRYPTION_KEY` ডিফল্টে খালি | startup check + স্পষ্ট error |
| SEC-25 | লো | Repo | `Providers.tsx` ও `providers.tsx` একই ফাইল | একটি নামেই রাখা |
| SEC-26 | ইনফো | Architecture | global middleware নেই; প্রতি route-এ guard মনে রাখতে হয় | middleware + per-route guard একসাথে |
| SEC-27 | মিডিয়াম | TOTP | backup/recovery code নেই; profile থেকে 2FA বন্ধ করার অপশন নেই | ১০টি one-time backup code + disable (admin-এর জন্য বন্ধ) |

---

## ৪. ক্রিটিক্যাল ২টি — সংক্ষেপে

### SEC-01 — Telegram webhook

**এখন:** secret না থাকলে যাচাই বন্ধ। যে কেউ `POST /api/telegram/webhook`-এ `{"callback_query":{"data":"approve:<id>"}}` পাঠিয়ে listing approve করতে পারে।

**পরিবর্তন:** secret ছাড়া কোনো request গ্রহণ করা হবে না। শুধু Telegram-এর নির্দিষ্ট হেডার দিয়ে যাচাই। approve/decline, message edit, test button — সব আগের মতোই থাকবে।

**ফল:** অনধিকার moderation বন্ধ; ফিচার অপরিবর্তিত।

### SEC-02 — Listing image ownership

**এখন:** ক্লায়েন্ট যা বলে (URL, storageKey, providerId) সার্ভার তাই বিশ্বাস করে। delete-এর সময় সেই key দিয়ে ফাইল মোছে।

**পরিবর্তন:** আপলোডের সময় `StoredFile`-এ মালিক (`uploadedById`) থাকে। লিস্টিং তৈরির সময় সার্ভার দেখবে — এই key **এই ব্যবহারকারীর**, এবং PENDING। মিললে সার্ভার নিজে বাকি তথ্য বসাবে। না মিললে ৪০০ error।

**ফল:** অন্যের ফাইল মুছে যাওয়া বন্ধ; Drive/আপলোড দুটোই কাজ করবে।

---

## ৫. হাই ৬টি — সংক্ষেপে

| আইডি | কী হবে |
|---|---|
| **SEC-03 (MCP)** | `?key=` **থাকবে**। সঙ্গে যোগ হবে: key-এর মেয়াদ (expiry) বা “কখনো expire হবে না” অপশন, শেষ ব্যবহারের সময়, rotate (নতুন key এনে পুরোনো বন্ধ), এবং লগে key লুকানো। Claude/অন্য client আগের মতোই `?key=` ব্যবহার করতে পারবে। |
| **SEC-04 (Headers)** | CSP ও security header যোগ। কোনো ফিচার বন্ধ হবে না; শুধু ব্রাউজার-স্তরের সুরক্ষা। |
| **SEC-05 (Rate limit)** | IP সঠিকভাবে নেওয়া; login/OTP/report/upload-এ fail closed; গণনা atomic। |
| **SEC-06 (Super Admin)** | প্রথম admin নির্দিষ্টভাবে সেট; একসাথে দুজন admin হওয়ার সুযোগ বন্ধ। |
| **SEC-07 (Typecheck)** | ৬টি TypeScript error ঠিক; Prisma JSON-এ `null` ঠিকভাবে ব্যবহার। |
| **SEC-08 (CI)** | lint + typecheck + test + build স্বয়ংক্রিয়ভাবে চালানোর ব্যবস্থা। |

---

## ৬. মিডিয়াম ১১টি — সংক্ষেপে

1. **SEC-09 Reports:** শুধু দৃশ্যমান listing/user-এ report; অস্তিত্ব ফাঁস হবে না।
2. **SEC-10 Admin phone:** verify করার আগে TOTP চাইবে, delete-এর মতোই।
3. **SEC-11 Proposals:** seller suspend থাকলে বা module বন্ধ থাকলে proposal আটকাবে।
4. **SEC-12 Offer price:** পূর্ণসংখ্যা, সর্বনিম্ন ০, সর্বোচ্চ সীমা; DB constraint।
5. **SEC-13 StoredFile attach:** নিজের ফাইলই attach করা যাবে।
6. **SEC-14 CSRF:** mutation-এ same-origin ও JSON content-type যাচাই।
7. **SEC-15 Uploads:** `kind` অনুযায়ী অনুমতি; magic-byte যাচাই; SVG বন্ধ।
8. **SEC-16 Modal:** focus trap, Escape, scroll lock, `role="dialog"`।
9. **SEC-17 Alt/rel:** সব ছবিতে `alt`, সব `_blank` লিংকে `rel`।
10. **SEC-18 Lint:** `!-template/` ignore; lint আবার ব্যবহারযোগ্য।
11. **SEC-27 TOTP:** backup code + profile থেকে disable (admin-এর জন্য বন্ধ)।

### ৬.১ SEC-12 — Offer price limit: বাস্তব উদাহরণ

**এখন:** কোড শুধু দেখে সংখ্যাটি `>= 0` কি না। কোনো সর্বোচ্চ সীমা নেই, পূর্ণসংখ্যা কি না তাও দেখে না।

**সমস্যার উদাহরণ**

-一本书ের দাম **৫০০ টাকা**। কেউ offer দিল **২,০০,০০০ টাকা** — সিস্টেম তা-ই গ্রহণ করবে। seller-এর inbox-এ অসম্ভব দাম দেখাবে।
- কেউ `offerPrice: 12.5` পাঠালে Prisma `Int` ফিল্ডে লেখার সময় **server error (500)** হতে পারে।
- কেউ `offerPrice: 3000000000` (৩০০ কোটি) পাঠালে `Int`-এর সীমা (২,১৪,৭৪,৮৩,৬৪৭) ছাড়িয়ে যায় — **500 error**।
- ভুল করে `999999999999` পাঠালে DB-তে না ঢুকে ব্যবহারকারী শুধু “something went wrong” দেখবে।

**যা করব**

- শুধু **পূর্ণসংখ্যা** গ্রহণ (`12.5` → 400)।
- `0 ≤ offerPrice ≤ 1,00,00,000` (১ কোটি টাকা) — অথবা **listing price × ১০**, যেটি ছোট।
- উদাহরণ: দাম ৫০০ টাকা → সর্বোচ্চ offer ৫,০০০ টাকা (৫০০ × ১০)। দাম ০ (giveaway) → offer ০।
- একই সীমা UI input-এ, API-তে, এবং DB `CHECK` constraint-এ — তিন জায়গায়।
- ভুল হলে পরিষ্কার বাংলা+ইংরেজি message: “Offer must be a whole number between 0 and 5,000.”

### ৬.২ SEC-14 — “Shared guard” মানে কী?

**সমস্যা:** সাইটে অসংখ্য `POST`/`PATCH`/`DELETE` API আছে (listing create, proposal, report, upload, admin action…)। প্রতিটিতে আলাদা করে same-origin check লেখা মানে এক জায়গায় ভুলে গেলেই ফাঁক।

**Shared guard:** একটি **সাধারণ helper function**, যা সব mutation route শুরুতে একবার কল করবে। যেমন:

```ts
// src/lib/request-guard.ts
export function assertSameOrigin(request: Request): Response | null {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}
```

তারপর প্রতিটি route-এ মাত্র দুই লাইন:

```ts
const guard = assertSameOrigin(request);
if (guard) return guard;
```

**বাস্তব উদাহরণ**

ধরুন `evil.com`-এ একটি লুকানো form আছে যা স্বয়ংক্রিয়ভাবে `hatbadal.com/api/listings`-এ POST করে। ব্যবহারকারী hatbadal-এ লগইন থাকলে ব্রাউজার cookie পাঠাতে পারে। Guard দেখবে `Origin: https://evil.com`, কিন্তু `Host: hatbadal.com` — তাই **403** দিয়ে আটকে দেবে। একই guard `text/plain` form দিয়ে JSON পাঠানোর চেষ্টাও আটকাবে (শুধু `application/json` গ্রহণ)।

**কেন দরকার:** NextAuth cookie সাধারণত `SameSite=Lax`, তাই অনেক CSRF আগেই আটকায়। কিন্তু এটি **দ্বিতীয় স্তর** — ভবিষ্যতে cookie config বদলালে, পুরোনো ব্রাউজারে, বা কোনো নতুন route-এ ভুল হলে এটি রক্ষা করবে।

---

## ৭. লো / ইনফো ৮টি — সংক্ষেপে

- **SEC-19:** button-এ `type="button"`; editable list-এ stable key।
- **SEC-20:** non-Drive ছবির host সীমিত; ভাঙা ছবিতে fallback।
- **SEC-21:** experimental cache flag — version pin ও cache test।
- **SEC-22:** delete policy স্পষ্ট; account delete/anonymise।
- **SEC-23:** log-এ `key`, `secret`, `token` লুকানো।
- **SEC-24:** `ENCRYPTION_KEY` না থাকলে startup-এ স্পষ্ট error।
- **SEC-25:** একই ফাইলের দুই নাম (`Providers.tsx`/`providers.tsx`) পরিষ্কার।
- **SEC-26:** global middleware + প্রতি route-এর guard — দুই স্তর।

---

## ৮. MCP — ফিচার অপরিবর্তিত, শুধু উন্নতি

আপনার নির্দেশ স্পষ্ট: **`?key=` প্যারামিটার থাকবে**, কারণ Claude বা অন্য client-এ এটি সহজ।

তাই পরিকল্পনা বদলানো হয়েছে:

| আগের পরামর্শ | নতুন সিদ্ধান্ত |
|---|---|
| `?key=` বাদ দেওয়া | **থাকবে** — header ও query দুটোই সমর্থিত |
| শুধু header | header আগের মতোই থাকবে, query-ও থাকবে |
| — | key-তে **expiry** যোগ: “৭ দিন / ৩০ দিন / ৯০ দিন / কখনো নয়” |
| — | **rotate** বাটন: নতুন key তৈরি, পুরোনোটি disable |
| — | `lastUsedAt` দেখানো |
| — | লগে key redact (যাতে লগ থেকে চুরি না হয়) |

**নিরাপত্তা:** query প্যারামিটার থাকলেও key URL-এ থাকবে — তাই লগ/রেফারার যেন না পড়ে সেটা নিশ্চিত করব। ফিচার একই থাকবে।

---

## ৯. TOTP — যা যোগ হবে (আপনার অনুরোধ)

বর্তমানে `/totp-setup`-এ সেটআপ আছে, কিন্তু প্রোফাইলে **ব্যবস্থাপনা** নেই।

### ৯.১ Backup / recovery codes

- সেটআপ সম্পন্ন হলে **১০টি একবার-ব্যবহারযোগ্য কোড** দেখানো হবে।
- কোডগুলো ডাউনলোড/কপি করা যাবে; ডাটাবেসে **hash** করে রাখা হবে (প্লেইন নয়)।
- ফোন হারালে বা authenticator মুছে গেলে এই কোড দিয়ে login/step-up করা যাবে।
- প্রতিটি কোড একবারই ব্যবহার হবে; ব্যবহার হলে “used” হয়ে যাবে।
- “নতুন কোড তৈরি করুন” বাটন — পুরোনো কোড বাতিল হয়ে যাবে।

### ৯.২ প্রোফাইল থেকে 2FA বন্ধ করা

- সাধারণ ব্যবহারকারী: প্রোফাইলে “Two-step verification” কার্ডে **Disable** বাটন।
- বন্ধ করার আগে বর্তমান TOTP কোড (বা backup code) চাইবে।
- বন্ধ করলে secret ও backup codes মুছে যাবে; audit log-এ 기록 হবে।
- **Admin/Super Admin:** বাটন **disabled** থাকবে, সঙ্গে বার্তা — “Admin account-এ two-step verification বাধ্যতামূলক; বন্ধ করা যাবে না।”
- Admin-এর জন্য শুধু **backup codes regenerate** করা যাবে (নিরাপত্তার জন্য)।

### ৯.৩ কেন এটা নিরাপদ

- Backup code hash করা থাকবে, তাই DB leak হলেও কোড ব্যবহার করা যাবে না।
- Disable করার সময় fresh TOTP চাওয়া হবে, তাই শুধু session চুরি করে 2FA বন্ধ করা যাবে না।
- Admin-এর জন্য disable বন্ধ — admin প্যানেলের নিরাপত্তা অটুট থাকবে।

---

## ১০. ধাপে ধাপে কাজের পরিকল্পনা

### ধাপ ০ — আজই (২–৪ ঘণ্টা)

1. Telegram webhook: secret বাধ্যতামূলক, fail closed।
2. Listing image: সার্ভার-সাইড মালিকানা যাচাই।
3. `markStoredFilesAttached`-এ ownership যাচাই।
4. Admin phone PATCH-এ TOTP।
5. ৬টি TypeScript error ঠিক।
6. `!-template/` lint ignore।

### ধাপ ১ — প্রথম সপ্তাহ

1. Security headers + CSP (report-only → enforce)।
2. Rate limiter ঠিক করা।
3. Super Admin নির্দিষ্টভাবে সেট।
4. MCP key expiry + rotation + redaction (`?key=` অক্ষুণ্ণ)।
5. CSRF/Origin guard।
6. Offer price সীমা + proposal-এ seller/module যাচাই।
7. `/api/health`।

### ধাপ ২ — দ্বিতীয়/তৃতীয় সপ্তাহ (TOTP + UI)

1. **Backup codes** (generate, hash, verify, regenerate)।
2. **Profile-এ 2FA disable** — admin-এর জন্য disabled।
3. Shared Modal (focus trap, Escape, scroll lock)।
4. Alt/rel/button type।
5. Loading/empty/error state।

### ধাপ ৩ — টেস্ট ও CI

1. GitHub Actions।
2. Unit test: proposal, limit, media, encryption, TOTP, rate limit।
3. Integration test: listing delete ownership, proposal lifecycle, admin guard, Telegram auth।
4. Playwright smoke test।

### ধাপ ৪ — দীর্ঘমেয়াদি

1. External penetration test।
2. Load test।
3. Account delete/anonymise।
4. Structured log + alert।
5. Backup/restore drill।

---

## ১১. যা পরিবর্তন হবে না (নিশ্চিত)

- MCP-এর `?key=` কোয়েরি প্যারামিটার — **থাকবে**।
- MCP-এর সব tool, scope, key create/reveal — **থাকবে**।
- Google Drive লিংক ও আপলোড — **থাকবে**।
- Telegram approve/decline ও test message — **থাকবে**।
- TOTP সেটআপ পদ্ধতি — **থাকবে**; শুধু backup/disable যোগ।
- Admin-এর বাধ্যতামূলক TOTP — **থাকবে**।
- বর্তমান ডিজাইন, ভাষা, মডিউল, ক্যাশ — **অপরিবর্তিত**।

---

## ১২. এখন আপনার সিদ্ধান্ত দরকার

আমি ধাপ ০ শুরু করব কি?

- **হ্যাঁ, ধাপ ০ শুরু করুন** — উপরের ৬টি নিরাপত্তা/বিল্ড ফিক্স।
- **আগে শুধু MCP + TOTP পরিকল্পনা দেখান** — expiry/rotation ও backup code-এর বিস্তারিত ডিজাইন।
- **পুরো রিপোর্ট আরও বিস্তারিত বাংলায় চাই** — প্রতিটি ফাইলের লাইন নম্বরসহ।

> কোনো কোড পরিবর্তন করার আগে আপনার অনুমোদন নেওয়া হবে। এই ডকুমেন্টে কোনো ফিচার বাদ দেওয়ার প্রস্তাব নেই।
