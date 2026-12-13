import type { Metadata } from "next";
import { connection } from "next/server";
import LegalDocument from "@/components/site/LegalDocument";
import { getSetting } from "@/lib/site-settings";

// Public page, no sign-in required. The contact email comes from
// Site Settings (BASIC, contact_email) at request time so an admin
// change shows here without a rebuild. If the settings read fails,
// the page still renders and points to the Support page instead.

const title = "শর্তাবলি · Terms & Conditions · হাতবদল HatBodol";
const description =
  "হাতবদল (HatBodol) শর্তাবলি: শুধু সংযোগকারী সেবা, সামনাসামনি লেনদেন, অগ্রিম পেমেন্ট নয়, কোনো কমিশন নেই, বিজ্ঞাপন ও প্রস্তাবের নিয়ম, রিজার্ভ ও মডারেশন। HatBodol Terms: connector-only service, face-to-face deals, no advance payment, no commission, listing and proposal rules, reserve and moderation.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/terms" },
  openGraph: {
    type: "website",
    title,
    description,
    url: "/terms",
    siteName: "হাতবদল · HatBodol",
    images: [{ url: "/api/brand/logo", alt: "HatBodol" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/api/brand/logo"],
  },
};

export default async function TermsPage() {
  await connection();
  let contactEmail: string | null = null;
  try {
    const value = await getSetting<string>("BASIC", "contact_email", "");
    contactEmail = String(value ?? "").trim() || null;
  } catch {
    contactEmail = null;
  }
  return <LegalDocument kind="terms" contactEmail={contactEmail} />;
}
