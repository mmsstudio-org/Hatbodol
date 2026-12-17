# SEO and public file routes

HatBadal serves the standard public files search engines, ad
networks, AI assistants and security researchers look for. All of
them are dynamic route handlers, so they follow Site Settings
without a redeploy. None of them needs login, and none of them
exposes secrets or user data.

## Canonical base URL

Every absolute URL in these files is built from one canonical
base, resolved in this order:

1. Site Settings, Technical, Public site URL (`site_public_url`)
2. The older Technical `site_url` key, if present
3. `NEXTAUTH_URL`, then `NEXT_PUBLIC_SITE_URL`
4. The origin of the current request
5. `http://localhost:3000`, development only

Set Public site URL to the deployed domain in production so the
sitemap and robots URLs never depend on the request host. A bare
domain without a scheme is accepted (https is assumed, http for
localhost), and any path in the value is ignored because the site
is served from the root.

The root layout metadata and the Organization/WebSite JSON-LD use
the environment only (`NEXTAUTH_URL`, then
`NEXT_PUBLIC_SITE_URL`), because layout metadata is static and
must not read the database on every page. Keep `NEXTAUTH_URL` set
to the production domain as well so link previews and structured
data carry absolute URLs.

## Routes

| Route | What it serves |
| --- | --- |
| `/robots.txt` | Crawl rules plus the absolute sitemap URL |
| `/sitemap.xml` | Static public pages, enabled module list pages, published blog posts, the gallery page and ACTIVE listings |
| `/ads.txt` | Authorized digital sellers line for Google AdSense, when configured |
| `/llms.txt` | Concise markdown summary for AI assistants: purpose, key pages, policies, safety rules |
| `/.well-known/security.txt` | Security contact (RFC 9116) |
| `/security.txt` | Same body as the .well-known file, for scanners that only check the root |
| `/manifest.webmanifest` | PWA manifest from `src/app/manifest.ts` |

### robots.txt

Public pages are allowed. These private areas are disallowed:
`/admin`, `/api/`, `/profile`, `/proposals`, `/my-listings`,
`/notifications`, `/post`, `/settings`, `/login`, `/onboarding`,
`/totp-challenge`, `/totp-setup` and `/offline`.
`/api/brand/` is explicitly allowed before the `/api/` disallow
so the logo and favicon endpoints stay crawlable for image
indexing and link previews. The admin area also sends a noindex
meta tag as a second lock.

### sitemap.xml

Included, in order: `/`, `/listings`, `/blog`, `/gallery`,
`/safety`, `/support`, `/privacy`, `/terms`, the list page of
every enabled module (for example `/mess-seats` only while that
module is on), ACTIVE listings of enabled modules (newest first,
capped at 5000, with `lastmod`), and published blog posts
(newest first, capped at 1000, with `lastmod`). Gallery items
have no detail routes, so only `/gallery` itself is listed.
Listing URLs use the canonical `/listing/<slug>` form for every
module. If the database is unreachable, the static entries are
still served; the sitemap never returns an error page.

### ads.txt and the AdSense publisher ID

Set the ID in Site Settings, Technical, SEO & ads, Google
AdSense Publisher ID (`adsense_publisher_id`, default empty,
max 32 characters). Accepted forms: `pub-` plus digits, bare
digits, or the `ca-pub-` form from AdSense ad code; the value is
normalised to `pub-` plus digits when saved, and an invalid
value is rejected with a clear error.

When a valid ID is configured, `/ads.txt` serves exactly one
line:

```text
google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
```

When the setting is empty or invalid, the file is comment-only
and claims no seller account. A publisher ID is never invented.
The ID is public by design and is not stored as a secret; that
is the whole point of ads.txt. AdSense also needs the domain
itself approved in the AdSense account; ads.txt alone does not
turn ads on, and no ad code is added by this setting.

### llms.txt

A short markdown summary of what HatBadal is, the key public
URLs, the policy pages and the marketplace safety rules (meet in
public, inspect before paying, never pay in advance, never share
OTPs or PINs). It contains public information only.

### security.txt

Contact is the public contact email from Site Settings (Basic,
Contact email) as a `mailto:` when one is set, otherwise the
support page URL. `Preferred-Languages` is `bn, en`, and
`Canonical` points at the `.well-known` URL. `Expires` is fixed
at 2027-12-13; renew it before that date by updating
`securityTxtResponse` in `src/lib/seo-server.ts`, or scanners
will treat the file as stale.

## Structured data

- Root layout: Organization and WebSite JSON-LD with a
  SearchAction targeting `/listings?q={search_term_string}`
  (`q` is the real search parameter). URLs are absolute when an
  environment base is configured and omitted otherwise.
- Listing detail (`/listing/<slug>`): Product and Offer JSON-LD
  for ACTIVE listings only, with price in BDT, availability,
  condition, images, description and the canonical slug URL. No
  seller name, phone or other personal data is included.
  Non-ACTIVE listings get a generic title and noindex, so a
  pending, sold or hidden listing never leaks through metadata.

## Caching

Text routes send `Cache-Control: public, max-age=3600,
s-maxage=3600, stale-while-revalidate=86400`, except the sitemap
which uses a shorter browser cache (`max-age=300`) because new
listings appear often. Content types are `text/plain` (robots,
ads, security), `text/markdown` (llms) and `application/xml`
(sitemap), all with UTF-8.

## Public exposure audit

- The only Technical setting value any of these routes publishes
  is the AdSense publisher ID in `/ads.txt`, which is public by
  design.
- `security.txt` publishes the contact email only because it is
  already public in the footer; leave Contact email empty to
  publish the support page instead.
- No secret setting (tokens, keys, passwords), no user record
  and no seller contact detail appears in any of these files or
  in the JSON-LD.

## Verify after deploy

```bash
curl -s https://your-domain.example.com/robots.txt
curl -s https://your-domain.example.com/sitemap.xml | head
curl -s https://your-domain.example.com/ads.txt
curl -s https://your-domain.example.com/llms.txt
curl -s https://your-domain.example.com/.well-known/security.txt
curl -s https://your-domain.example.com/security.txt
curl -s https://your-domain.example.com/manifest.webmanifest
```

## Social share cards (Open Graph / Twitter)

Every public surface serves a generated 1200x630 JPEG share card via
the `opengraph-image` and `twitter-image` file conventions
(`src/lib/og-card.tsx`), so Facebook, WhatsApp, X and Telegram
previews always carry a proper image:

| Surface | Card |
| --- | --- |
| `/` and any page without its own card | Settings logo, brand name and Bangla tagline on theme green |
| `/listing/[id]` and module detail pages | Photo, title, module, author/category/area, price in Bangla digits |
| `/blog/[slug]` | Cover, category, title, excerpt |
| `/tutors/[id]` | Photo, name, subjects, university, monthly salary |
| Module list, blog, gallery, support, safety pages | Generic section card |

Rules that keep previews honest and private:

- Only ACTIVE listings, PUBLISHED blog posts and live tutors get a
  personal card. Anything else gets the generic card, so a
  pending or rejected title never leaks into a preview.
- A missing or broken photo falls back to a branded panel; the
  card never fails over a bad image URL. Photos are normalised to
  JPEG server-side because uploads are WebP.
- Bangla text uses Hind Siliguri fetched from Google Fonts at
  runtime and embedded in an SVG rendered by sharp. The
  next/og renderer (Satori) cannot shape Bengali conjuncts, so
  it is deliberately not used. JPEG output keeps cards around
  40-150 KB so WhatsApp previews accept them.
- Cards send `Cache-Control: public, max-age=3600,
  s-maxage=86400, stale-while-revalidate=604800`. Facebook caches
  previews on its side too: after a logo or title change, use the
  Facebook Sharing Debugger "Scrape Again" to refresh a URL.
- `NEXTAUTH_URL` (or `NEXT_PUBLIC_SITE_URL`) must be the public
  HTTPS domain in production, otherwise preview image URLs are
  relative or point at localhost and platforms drop them.
