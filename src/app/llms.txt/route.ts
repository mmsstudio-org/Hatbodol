// HatBodol: llms.txt.
// A concise markdown summary for AI assistants and other machine
// readers: what HatBodol is, the key public pages, the policies
// and the marketplace safety rules. Public information only; no
// user data, no settings values, no secrets.

import { connection } from "next/server";
import { absoluteUrl, textResponse } from "@/lib/seo";
import { getCanonicalBaseUrl } from "@/lib/seo-server";

export async function GET(request: Request) {
  await connection();
  const base = await getCanonicalBaseUrl(request);
  const u = (path: string) => absoluteUrl(base, path);
  const body = `# HatBodol (হাতবদল)

> HatBodol (হাতবদল) is a free community platform, volunteer-run used-books, tutor and student marketplace for Bangladesh: books, tutors and everything for study in one place. Students buy and sell used textbooks, find tutors and other student essentials face to face, with no commission, and the platform is free to use, funded by voluntary donations. The site is bilingual: Bangla first, English second.

## What it is

- A listing board: sellers post an item, buyers send a proposal on the site, and the two meet in person to inspect the item and pay in cash.
- Based in Bangladesh; open to students wherever they study.
- The core module is used books. Other modules (new books, mess seats, household items, mess-leaving bundles, giveaways, book swaps) appear only when an admin enables them.
- Contact details are not public. A seller phone number is shared only with the accepted or reserved buyer, and only when the seller keeps contact sharing on.
- HatBodol does not process payments for listings, does not ship items and takes no commission.

## Key pages

- [Home](${u("/")}): overview and latest listings.
- [Used books and listings](${u("/listings")}): browse and search active listings. Search uses the q parameter, for example ${u("/listings?q=physics")}.
- [Blog](${u("/blog")}): guides and announcements.
- [Gallery](${u("/gallery")}): photos and tutorial videos.
- [Safety](${u("/safety")}): meeting, payment and reporting rules.
- [Support](${u("/support")}): how to support the project with a donation.
- [Sitemap](${u("/sitemap.xml")}): every public page, blog post and active listing.

## Policies

- [Privacy Policy](${u("/privacy")})
- [Terms and Conditions](${u("/terms")})
- [Safety rules](${u("/safety")})

## Marketplace safety

- Meet in a busy public place during the day, and bring a friend if possible. Never go to a stranger's home or mess for a first meeting.
- Inspect the item in person, then pay in cash face to face. Never pay in advance by bKash, bank or any other channel; an advance payment request is a red flag.
- Do not put phone numbers, addresses or social media IDs in a listing description. Contact happens through proposals on the site.
- Never share OTPs, passwords or bKash PINs. A HatBodol admin never asks for these.
- Report a suspicious listing from its page; only an admin sees the report. In an emergency in Bangladesh, call ৯৯৯ (999).

## Notes for machine readers

- Public listing pages live at ${u("/listing/")}<slug> and are also listed in the sitemap.
- Private areas (admin, profile, proposals, notifications, posting, settings and auth pages) are disallowed in ${u("/robots.txt")} and require login.
- Security contact details are in ${u("/.well-known/security.txt")}.
`;
  return textResponse(body, "text/markdown; charset=utf-8");
}
