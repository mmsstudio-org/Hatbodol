"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useLang, useSetLang, type Lang } from "@/lib/i18n";
import { Segmented } from "@/components/ui/tabs";

// Shared legal document for the public Privacy Policy and Terms
// pages. One language at a time, following the site language, with
// a BN/EN switch on the page itself. A ?lang=bn or ?lang=en link
// opens that version directly and syncs the site language.
// Layout uses the shared Tailwind container width only.


import {
  EFFECTIVE_BN,
  EFFECTIVE_EN,
  type Block,
  type LegalDoc,
} from "./legal-types";
import { PRIVACY } from "./legal-privacy";
import { TERMS } from "./legal-terms";

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

function bnNum(n: number): string {
  return String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((block, i) =>
        Array.isArray(block) ? (
          <ul
            key={i}
            className="mt-3 list-disc space-y-2 pl-6 text-[15px] leading-relaxed text-muted marker:text-accent"
          >
            {block.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={i} className="mt-3 text-[15px] leading-relaxed text-muted">
            {block}
          </p>
        ),
      )}
    </>
  );
}

function LanguagePart({
  doc,
  lang,
}: {
  doc: LegalDoc;
  lang: "bn" | "en";
}) {
  const isBn = lang === "bn";
  return (
    <section lang={lang} aria-label={isBn ? "বাংলা" : "English"}>

      <nav
        aria-label={isBn ? "সূচিপত্র" : "Contents"}
        className="mt-5 rounded-lg border border-line bg-surface p-5"
      >
        <div className="text-[14px] font-bold">
          {isBn ? "সূচিপত্র" : "Contents"}
        </div>
        <ol className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
          {doc.sections.map((section, i) => (
            <li key={section.id} className="text-[14px]">
              <a
                href={`#${lang}-${section.id}`}
                className="text-muted hover:text-accent"
              >
                <span className="font-semibold text-accent">
                  {isBn ? bnNum(i + 1) : i + 1}.
                </span>{" "}
                {isBn ? section.bnHeading : section.enHeading}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-6 grid gap-4">
        {doc.sections.map((section, i) => (
          <article
            key={section.id}
            id={`${lang}-${section.id}`}
            className="scroll-mt-24 rounded-lg border border-line bg-surface p-5 md:p-6"
          >
            <h3 className="flex items-center gap-2.5 text-[17px] font-bold">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent-s text-[13px] font-bold text-accent">
                {isBn ? bnNum(i + 1) : i + 1}
              </span>
              {isBn ? section.bnHeading : section.enHeading}
            </h3>
            <Blocks blocks={isBn ? section.bn : section.en} />
          </article>
        ))}
      </div>
    </section>
  );
}

export default function LegalDocument({
  kind,
  contactEmail,
  initialLang,
}: {
  kind: "privacy" | "terms";
  contactEmail?: string | null;
  initialLang?: Lang | null;
}) {
  const doc = kind === "privacy" ? PRIVACY : TERMS;
  const otherHref = kind === "privacy" ? "/terms" : "/privacy";
  const email = contactEmail?.trim() ? contactEmail.trim() : null;
  const lang = useLang();
  const setLang = useSetLang();
  const isBn = lang === "bn";

  // A ?lang= link (hreflang, reviewer, shared link) opens that
  // version and syncs the site language to match.
  useEffect(() => {
    if (initialLang && initialLang !== lang) setLang(initialLang);
    // Only on first mount for the incoming link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchLang = (next: Lang) => {
    setLang(next);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("lang", next);
      url.hash = "";
      window.history.replaceState(null, "", url);
    } catch {
      /* ignore */
    }
  };

  const linkClass =
    "inline-flex h-11 items-center rounded-[6px] border border-line px-4 text-[14px] font-semibold hover:bg-surface2";

  return (
    <div className="container pt-8 pb-12 md:pt-12 md:pb-16" lang={lang}>
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-muted"
      >
        <Link href="/" className="hover:text-accent">
          {isBn ? "হোম" : "Home"}
        </Link>
        <span aria-hidden>/</span>
        <Link href="/privacy" className="hover:text-accent">
          {isBn ? "গোপনীয়তা নীতি" : "Privacy Policy"}
        </Link>
        <span aria-hidden>/</span>
        <Link href="/terms" className="hover:text-accent">
          {isBn ? "শর্তাবলি" : "Terms & Conditions"}
        </Link>
      </nav>

      <header className="mt-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[14px] font-bold tracking-wide text-accent">
              {isBn ? "হাতবদল" : "HatBodol"}
            </p>
            <h1 className="mt-2 font-serif text-[30px] font-bold leading-tight md:text-[40px]">
              {isBn ? doc.bnTitle : doc.enTitle}
            </h1>
            <p className="mt-3">
              <span className="inline-flex items-center rounded-full bg-accent-s px-3 py-1 text-[14px] font-semibold text-accent">
                {isBn ? EFFECTIVE_BN : EFFECTIVE_EN}
              </span>
            </p>
          </div>
          <div className="w-44 shrink-0">
            <Segmented
              items={["বাংলা", "English"]}
              active={isBn ? 0 : 1}
              onChange={(i) => switchLang(i === 0 ? "bn" : "en")}
            />
          </div>
        </div>
        <p className="mt-5 text-[16px] leading-relaxed">
          {isBn ? doc.bnIntro : doc.enIntro}
        </p>
      </header>

      <section
        aria-label={isBn ? "সংক্ষেপে" : "In short"}
        className="mt-8 rounded-lg border border-accent/30 bg-accent-s/40 p-5 md:p-6"
      >
        <h2 className="text-[16px] font-bold">
          {isBn ? "সংক্ষেপে" : "In short"}
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-[15px] leading-relaxed marker:text-accent">
          {(isBn ? doc.bnSummary : doc.enSummary).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <div className="mt-10">
        <LanguagePart doc={doc} lang={lang} />
      </div>

      <section className="mt-12 rounded-lg border border-line bg-surface p-5 md:p-6">
        <h2 className="text-[17px] font-bold">
          {isBn ? "যোগাযোগ" : "Contact"}
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          {isBn
            ? `প্রশ্ন থাকলে সহায়তা পেজের মাধ্যমে জানান${email ? ", অথবা নিচের ইমেইলে লিখুন" : ""}।`
            : `For questions, contact us through the Support page${email ? ", or write to the email below" : ""}.`}
        </p>
        {email && (
          <p className="mt-3 text-[15px]">
            <a
              href={`mailto:${email}`}
              className="font-semibold text-accent hover:underline"
            >
              {email}
            </a>
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/" className={linkClass}>
            {isBn ? "হোম" : "Home"}
          </Link>
          <Link href={otherHref} className={linkClass}>
            {kind === "privacy"
              ? isBn
                ? "শর্তাবলি"
                : "Terms & Conditions"
              : isBn
                ? "গোপনীয়তা নীতি"
                : "Privacy Policy"}
          </Link>
          <Link href="/support" className={linkClass}>
            {isBn ? "সহায়তা" : "Support"}
          </Link>
        </div>
      </section>
    </div>
  );
}
