import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import LegalSkeleton from "@/components/site/LegalSkeleton";
import LegalDocument from "@/components/site/LegalDocument";
import { getSetting } from "@/lib/site-settings";

// Public page, no sign-in required. One language at a time:
// ?lang=bn or ?lang=en opens that version (hreflang below), the
// page switch and the site language stay in sync. The contact
// email comes from Site Settings (BASIC, contact_email) at
// request time. If the settings read fails, the page still
// renders and points to the Support page instead.

const TEXT = {
  bn: {
    title: "গোপনীয়তা নীতি · হাতবদল",
    description:
      "হাতবদল গোপনীয়তা নীতি: Google লগইন, ফোন নম্বর, বিজ্ঞাপন, প্রস্তাব, Firebase ও Telegram প্রক্রিয়াকরণ, তথ্য সংরক্ষণ ও আপনার অধিকার।",
  },
  en: {
    title: "Privacy Policy · HatBodol",
    description:
      "HatBodol Privacy Policy: Google sign-in, phone numbers, listings, proposals, Firebase and Telegram processing, retention and your rights.",
  },
} as const;

type Lang = keyof typeof TEXT;

function parseLang(value: string | string[] | undefined): Lang | null {
  return value === "bn" || value === "en" ? value : null;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string | string[] }>;
}): Promise<Metadata> {
  const lang = parseLang((await searchParams).lang) ?? "bn";
  const { title, description } = TEXT[lang];
  const url = `/privacy?lang=${lang}`;
  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: {
        bn: "/privacy?lang=bn",
        en: "/privacy?lang=en",
        "x-default": "/privacy",
      },
    },
    openGraph: {
      type: "website",
      title,
      description,
      url,
      siteName: lang === "bn" ? "হাতবদল" : "HatBodol",
      locale: lang === "bn" ? "bn_BD" : "en_US",
      images: [{ url: "/api/brand/logo", alt: "HatBodol" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/api/brand/logo"],
    },
  };
}

// The page shell prerenders; the language and the contact email are
// read inside <Suspense> by a child component, so a navigation into
// this route stays instant and shows the legal skeleton meanwhile.
export default function PrivacyPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<LegalSkeleton />}>
      <PrivacyContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PrivacyContent({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  await connection();
  const initialLang = parseLang((await searchParams).lang);
  let contactEmail: string | null = null;
  try {
    const value = await getSetting<string>("BASIC", "contact_email", "");
    contactEmail = String(value ?? "").trim() || null;
  } catch {
    contactEmail = null;
  }
  return (
    <LegalDocument
      kind="privacy"
      contactEmail={contactEmail}
      initialLang={initialLang}
    />
  );
}
