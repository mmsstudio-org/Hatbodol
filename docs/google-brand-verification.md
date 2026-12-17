# Google brand verification checklist for HatBadal

Purpose: get the HatBadal name and logo approved on the Google OAuth
consent screen, so users see the real brand when they sign in with
Google. This checklist prepares everything Google reviewers check.
It does not guarantee approval. Google decides, and Google can ask
for changes or more information.

Replace `<your-domain>` everywhere below with the deployed domain,
for example `hatbadal.example.com`. Use the real deployed domain
only, never a localhost, tunnel or preview URL, in the live consent
screen.

## Exact values to enter

| Field in Google Cloud Console | Value |
| --- | --- |
| App name | `HatBadal` |
| User support email | A monitored email address you control, ideally on the same domain |
| App logo | The HatBadal logo file, see logo requirements below |
| Application home page | `https://<your-domain>/` |
| Application privacy policy link | `https://<your-domain>/privacy` |
| Application terms of service link | `https://<your-domain>/terms` |
| Authorized domains | `<your-domain>` (the registrable root domain only, no `https://`, no path, no subdomain) |
| Developer contact information | A monitored email address you control |

Notes on the values:

- App name must match the brand shown on the homepage. The site
  shows হাতবদল and HatBadal together, so `HatBadal` is the matching
  English app name. Do not add words like "official", "Google", or
  another product name to the app name.
- Homepage, privacy and terms URLs must all be on the same
  authorized domain, must use HTTPS, and must open in a private
  browser window with no login, no redirect to a login page, and
  no maintenance or coming-soon page.
- The privacy policy at `/privacy` and the terms at `/terms` are
  public, Bangla first with a full English version, and cross-link
  to the homepage and to each other. Keep them that way.
- Support email and developer contact email must be real inboxes
  that someone reads. Google sends verification questions there.
  If the same address is set as `contact_email` in Site Settings,
  it also appears on the privacy and terms pages and in the footer,
  which helps reviewers match the brand to the site.

## Before you start

- [ ] The site is deployed on the real domain with valid HTTPS.
- [ ] `https://<your-domain>/`, `/privacy` and `/terms` each load
      with HTTP 200 in a private window, signed out.
- [ ] The homepage clearly shows the HatBadal / হাতবদল name and
      logo and explains what the service does.
- [ ] The logo on the homepage matches the logo uploaded to the
      consent screen.
- [ ] The contact email in Site Settings (`contact_email`) is set,
      if you want it shown on the legal pages and footer.
- [ ] You are signed in to Google Cloud Console with the account
      that owns the OAuth client used by the site
      (`GOOGLE_CLIENT_ID`).
- [ ] That same Google account is a verified owner of the domain
      in Google Search Console, see the next section.

## Step 1: Verify domain ownership in Search Console

Google checks that the consent screen owner also owns the
authorized domain. The ownership must be visible to the same Google
account that submits the verification.

1. Open Google Search Console and add a Domain property for
   `<your-domain>` (the root domain, without `www`).
2. Add the TXT record Search Console gives you to the domain DNS.
3. Wait for DNS to propagate, then click Verify in Search Console.
4. Confirm the property shows you as a verified owner.
5. If a different Google account owns the Search Console property,
   add the Cloud Console account as an owner there too, or submit
   verification from the owning account. A mismatch here is a
   common silent blocker.

## Step 2: Fill the OAuth consent screen

In Google Cloud Console, open the project, then APIs and Services,
then OAuth consent screen (in newer consoles: Google Auth Platform,
then Branding).

1. User type: External. Publishing status: move to In production
   when you are ready for real users.
2. App name: `HatBadal`.
3. User support email: your monitored support address.
4. App logo: upload the HatBadal logo, see requirements below.
5. Application home page: `https://<your-domain>/`.
6. Application privacy policy link: `https://<your-domain>/privacy`.
7. Application terms of service link: `https://<your-domain>/terms`.
8. Authorized domains: add `<your-domain>` only.
9. Developer contact information: your monitored address.
10. Save. Fix every validation error before continuing.

Scopes note: HatBadal sign-in uses only the basic Google profile
information (name, email address and profile photo). Do not add
sensitive or restricted scopes. Extra scopes trigger a much heavier
OAuth verification, and the app does not need them. Brand
verification for the name and logo can still be required even with
only basic scopes.

## Step 3: Check the OAuth client

In APIs and Services, then Credentials, open the web OAuth client
the site uses.

- [ ] Authorized JavaScript origins includes
      `https://<your-domain>`.
- [ ] Authorized redirect URIs includes
      `https://<your-domain>/api/auth/callback/google`.
- [ ] Keep the localhost redirect URI only if you still need it for
      local development:
      `http://localhost:3000/api/auth/callback/google`.
- [ ] `NEXTAUTH_URL` in production is `https://<your-domain>`, so
      canonical, Open Graph and callback URLs use the same domain.

## Logo requirements

Follow the exact format and size limits shown in the console upload
dialog at submission time, because Google updates them. In
practice, prepare the logo like this:

- Square image, PNG or JPG, on a plain or transparent background.
- Large enough to stay sharp when shrunk, for example 512 by 512
  pixels, and within the console file size limit.
- The same logo mark as the homepage and favicon. Do not upload a
  different design, a screenshot, or a banner with small text.
- No other company logo, no Google logo, and no misleading badge
  such as a verified tick.
- Readable at small size. If the mark has fine detail, simplify it
  before uploading, and use the simplified version on the site too
  so they match.

## Step 4: Submit for brand verification

1. On the consent screen, look for the verification or branding
   status section and start the verification request.
2. Confirm the app name, logo, homepage, privacy and terms URLs
   one last time against the table at the top of this file.
3. Submit, then watch the developer contact inbox and the console
   status. Google may reply asking for a change, for example a
   clearer logo or a privacy policy fix.
4. If Google asks for a change, make the change on the live site
   first, confirm it in a private window, then reply or resubmit.
   Reviewers check the live URLs, not screenshots.
5. After approval, sign in to the site with a fresh Google account
   and confirm the consent screen shows the HatBadal name and logo
   without an unverified app warning.

Timelines vary. Do not promise users a date, and do not claim
Google has approved the brand until the console status says so.

## Common rejection causes

- Homepage, privacy or terms URL requires login, redirects to a
  login page, returns an error, or shows a maintenance page.
- Privacy or terms URL is on a different domain from the homepage,
  or the domain is missing from Authorized domains.
- The domain is not verified in Search Console, or it is verified
  under a different Google account than the one submitting.
- App name does not match the name on the homepage, or contains
  another brand, a generic word only, or misleading words.
- Logo does not match the site logo, is blurry, is not square,
  contains another trademark, or is mostly text.
- Privacy policy is missing, empty, a placeholder, or does not
  describe what data the app collects and how it is used. The
  HatBadal policy covers Google sign-in data, phone numbers,
  listings, proposals, Firebase, Telegram, storage, donations,
  cookies, retention and user rights. Keep it accurate when the
  app changes.
- Homepage does not explain what the app does, or looks like a
  parked, placeholder or under-construction page.
- Support or developer email bounces or is never read, so Google
  questions go unanswered and the request is closed.
- URLs use HTTP instead of HTTPS, a preview or tunnel domain, or a
  URL shortener.
- Sensitive or restricted scopes were added even though the app
  only needs basic profile information.

## After approval, keep it valid

- Keep `/privacy` and `/terms` public, accurate and on the same
  domain. Update the effective date on both pages when the content
  changes in a meaningful way.
- If the domain, app name or logo changes, update the consent
  screen and expect Google to review the brand again.
- If a new data type or processor is added to the app, update the
  privacy policy in the same release.
- Keep the Search Console domain property verified and the support
  inbox monitored.
