import type { Metadata } from "next";
import { connection } from "next/server";
import LegalDocument from "@/components/site/LegalDocument";
import { getSetting } from "@/lib/site-settings";

// Public page, no sign-in required. The contact email comes from
// Site Settings (BASIC, contact_email) at request time so an admin
// change shows here without a rebuild. If the settings read fails,
// the page still renders and points to the Support page instead.

const title = "গোপনীয়তা নীতি · Privacy Policy · হাতবদল HatBodol";
const description =
  "হাতবদল (HatBodol) গোপনীয়তা নীতি: Google লগইন, ফোন নম্বর, বিজ্ঞাপন, প্রস্তাব, Firebase ও Telegram প্রক্রিয়াকরণ, তথ্য সংরক্ষণ ও আপনার অধিকার। HatBodol Privacy Policy: Google sign-in, phone numbers, listings, proposals, Firebase and Telegram processing, retention and your rights.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/privacy" },
  openGraph: {
    type: "website",
    title,
    description,
    url: "/privacy",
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

export default async function PrivacyPage() {
  await connection();
  let contactEmail: string | null = null;
  try {
    const value = await getSetting<string>("BASIC", "contact_email", "");
    contactEmail = String(value ?? "").trim() || null;
  } catch {
    contactEmail = null;
  }
  return <LegalDocument kind="privacy" contactEmail={contactEmail} />;
}
