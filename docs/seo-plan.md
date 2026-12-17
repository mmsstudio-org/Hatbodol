# HatBadal SEO plan

Practical, Bangladesh-first, mobile-first, honest. No black-hat
tactics and no ranking guarantees. Google decides rankings from
content, relevance, links and time; this plan removes the technical
gaps and gives the content to compete with.

Scope order, per the brief: **Used Books first, Tutors second**,
then prepare the other modules.

## 1. Keyword research (Bangla / Banglish / English)

Search behaviour in Bangladesh is mixed script: users type Bangla,
Banglish (Bangla in Latin letters) and English in the same session.
Cover all three on the page, but keep one language primary in the
title so it stays short.

### Used Books (priority 1)

| Intent | Bangla | Banglish | English |
| --- | --- | --- | --- |
| Buy | পুরনো বই কেনা, বই কিনতে চাই | purano boi kena | buy used books |
| Sell | পুরনো বই বিক্রি, বই বিক্রি করব | purano boi bikri | sell used books |
| Exam books | HSC বই, SSC বই, ভর্তি বই, এডমিশন বই | admission book, HSC boi | HSC books, admission test books |
| Subject | পদার্থবিজ্ঞান বই, উচ্চতর গণিত বই | physics boi | physics book |
| Place | ময়মনসিংহে বই | Mymensingh e boi | used books Mymensingh |
| Area | চরপাড়া, গাঙ্গিনারপাড়, কাচিঝুলি, মাসকান্দা, টাউন হল, মেডিকেল কলেজ, BAU campus | — | book near BAU |

### Tutors (priority 2)

| Intent | Bangla | Banglish | English |
| --- | --- | --- | --- |
| Need a tutor | টিউটর লাগবে, শিক্ষক লাগবে | tutor lagbe | need a tutor |
| Find | টিউটর খুঁজছি | tutor khujchi | find a tutor Mymensingh |
| Teach | টিউশন চাই, টিউশন করব | tuition chai | home tutor job Mymensingh |
| Subject | গণিত টিউটর, ইংরেজি টিউটর | math tutor | math tutor |

### Secondary modules (prepare, do not push yet)

Mess seats: মেস সিট, বাসা ভাড়া ময়মনসিংহ, student hostel Mymensingh.
Household / mess-leaving: গৃহস্থালি জিনিস, মেস ছাড়ছি।
Giveaway: ফ্রি বই। Book swap: বই অদলবদল।

**Rule:** one keyword per page, matching the page's real content.
Do not stuff. A page that promises "HSC books Mymensingh" must show
HSC books in Mymensingh.

## 2. Page titles and meta descriptions

The shared builder `src/lib/page-seo.ts` now produces titles,
descriptions, keywords, canonical and geo tags for every public
page, with the Bangladesh + Mymensingh term sets added automatically.

Patterns:

- Module list page: `{Bangla} · {English} · HatBadal`, for example
  `পুরনো বই · Used Books · HatBadal`. Description leads with the
  place and the benefit.
- Home: `হাতবদল — ময়মনসিংহে পুরনো বই কেনা-বেচা · HatBadal — Used Books Mymensingh`.
- Listing detail: `{title} — {author} · {area} · HatBadal`, price in
  the description. Already generated per listing.
- Blog post: `{post title} · HatBadal` plus a one-line summary.
- Private pages (`/post`, `/profile`, `/proposals`, `/notifications`,
  `/favorites`, `/login`, onboarding, TOTP): `noindex`.

Keep titles under about 60 characters and descriptions under about
155, because Google truncates longer text on mobile.

## 3. Local and area SEO (the Mymensingh-first play)

This is the biggest opportunity and the current biggest gap.

- The launch data is live: Mymensingh division, district and Sadar
  upazila are enabled, with seven areas (Charpara, Ganginarpar,
  Kachijhuli, Maskanda, Medical College, Town Hall, BAU Campus).
  The sitemap lists no per-area pages yet.
- **Build area landing pages.** A route such as `/mymensingh` and
  `/area/{slug}` that lists that area's active items with a unique
  title, description and intro copy. Example:
  `চরপাড়ায় পুরনো বই · Used books in Charpara, Mymensingh`.
  Add each to the sitemap. This is what ranks for "used books
  Charpara" and similar, and it matches how you plan to grow area
  by area.
- Listings already take an `area` slug; the missing piece is a
  crawlable, indexable page per area rather than only a query string.
- **Google Business Profile:** once you have a real operating base,
  create one, keep the name, area and phone identical everywhere
  (site, profile, socials). Encourage honest reviews after deals.
- Keep address spellings identical across the site (Bangla and
  English), so Google ties the pages to one place.

## 4. Blog content strategy

The blog is the main way to rank for informational searches and to
build topical authority around "used books + Bangladesh + exam prep".
Publish in Bangla first, English second. Two to four posts a month is
enough if each is genuinely useful.

Content clusters (each cluster links to its module page):

1. **Exam and admission books** — "HSC ২০২৭ এর জন্য কোন বইগুলো দরকার",
   "ভর্তি পরীক্ষার সেরা গাইড বই", subject-by-subject book lists.
2. **Buying and selling guides** — "পুরনো বই কেনার সময় কী দেখবেন",
   "নিজের বই ভালো দামে বিক্রি করার উপায়".
3. **Study and exam tips** — routine, note-making, revision plans.
4. **Student life in Mymensingh** — mess life, budget, local study
   spots, BAU campus guides. This doubles as local SEO.
5. **Trust and safety** — how to meet safely, avoid advance payment.

Each post: one clear heading, real photos, internal links to the
matching module and area pages, and a call to action ("browse used
books in Mymensingh").

## 5. Technical SEO

Already in place and verified in this repo:

- Dynamic `sitemap.xml` (static pages, enabled modules, tutors,
  ACTIVE listings, published blog posts).
- `robots.txt` with private areas disallowed and the sitemap URL.
- `llms.txt`, `ads.txt`, `security.txt`, `manifest.webmanifest`.
- Canonical URLs, Open Graph and Twitter cards, a generated
  `/opengraph-image` share card.
- JSON-LD: Organization, WebSite + SearchAction, Product/Offer on
  ACTIVE listings.
- Per-page titles, descriptions, keywords and geo tags.
- Optional `GOOGLE_SITE_VERIFICATION` meta tag.

Still to do (after the domain is live):

1. Set `NEXTAUTH_URL` and Site Settings → Public site URL to the
   real HTTPS domain, so canonical and sitemap URLs are absolute.
2. Verify the domain in Google Search Console (DNS or the meta tag),
   then submit `/sitemap.xml`.
3. Add `BreadcrumbList` JSON-LD and visible breadcrumbs on listing
   and blog pages.
4. Add `LocalBusiness`/`Organization` `areaServed` for Mymensingh.
5. Check Core Web Vitals on mobile (the audience is phone-first):
   image sizes, layout shift, and the client startup fetches.
6. Consider `hreflang` correctness for bn-BD and en, and keep one
   canonical per language rather than duplicate pages.
7. Add area pages to the sitemap (section 3).

## 6. Growth ideas that fit a free, trust-based platform

- Post listings inside Facebook student groups and university
  pages for Mymensingh, always linking the site (real content, not
  spam).
- Partner with university clubs and coaching centres for book
  drives; they link back, which helps authority.
- Make sharing a listing one tap (WhatsApp, Messenger), so users
  spread links for you.
- Encourage satisfied users to leave honest Google reviews.
- Add a "sell your books" page optimised for the seller intent,
  since sellers bring the inventory that buyers search for.
- Track which areas get listings, and complete the area page for
  each before promoting it.

## 7. What this plan will not do

- It will not guarantee a first-place ranking, in Mymensingh or
  anywhere. Ranking depends on Google and on content and links
  building over time.
- It will not auto-approve Google brand verification. Google's
  reviewers decide that; the checklist in
  `docs/google-brand-verification.md` is the path, and it cannot be
  automated.
- It will not use fake reviews, fake claims or keyword stuffing.

## 8. Priority order

1. Build the Mymensingh area landing pages and add them to the
   sitemap (highest impact for local search).
2. Publish the first exam-book and Mymensingh student-life posts.
3. Go live on the real domain, verify Search Console, submit the
   sitemap.
4. Add breadcrumbs and `areaServed` structured data.
5. Grow listings per area, then repeat the area page for each new
   enabled area.
