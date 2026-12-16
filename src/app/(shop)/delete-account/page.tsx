import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import LegalSkeleton from "@/components/site/LegalSkeleton";
import LegalDocument from "@/components/site/LegalDocument";
import { getSetting } from "@/lib/site-settings";
import {
  DEFAULT_ACCOUNT_DELETION_GRACE_DAYS,
  getAccountDeletionGraceDays,
} from "@/lib/account-deletion";

// Public page, no sign-in required, static content. One language at
// a time: ?lang=bn or ?lang=en opens that version (hreflang below)
// and the page switch stays in sync with the site language. The
// support email (BASIC, contact_email) and the soft-delete waiting
// period (TECHNICAL, account_deletion_grace_days) come from Site
// Settings at request time, never hardcoded. If a settings read
// fails, the page still renders: the email is hidden and a neutral
// waiting-period sentence is shown.

const TEXT = {
  bn: {
    title: "অ্যাকাউন্ট ডিলিট · হাতবদল",
    description:
      "হাতবদলের অ্যাকাউন্ট কীভাবে ডিলিট করবেন, কী কী মুছে যাবে, কতদিন অপেক্ষা করতে হয় এবং আবার লগইন করে অ্যাকাউন্ট ফিরিয়ে আনার নিয়ম।",
  },
  en: {
    title: "Delete account · HatBodol",
    description:
      "How to delete your HatBodol account, what gets removed, how long the waiting period lasts, and how signing in again restores the account.",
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
  const url = `/delete-account?lang=${lang}`;
  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: {
        bn: "/delete-account?lang=bn",
        en: "/delete-account?lang=en",
        "x-default": "/delete-account",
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

// The page shell prerenders; the language, the contact email and the
// waiting period are read inside <Suspense> by a child component, so
// a navigation into this route stays instant and shows the legal
// skeleton meanwhile.
export default function DeleteAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<LegalSkeleton />}>
      <DeleteAccountContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DeleteAccountContent({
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
  let graceDays = DEFAULT_ACCOUNT_DELETION_GRACE_DAYS;
  try {
    graceDays = await getAccountDeletionGraceDays();
  } catch {
    graceDays = DEFAULT_ACCOUNT_DELETION_GRACE_DAYS;
  }
  return (
    <LegalDocument
      kind="delete-account"
      contactEmail={contactEmail}
      graceDays={graceDays}
      initialLang={initialLang}
    />
  );
}
