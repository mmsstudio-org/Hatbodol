"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useLang, useT2, num } from "@/lib/i18n";
import { COMPANY } from "@/lib/data";
import { Icon } from "@/components/ui";
import BrandLogo from "./BrandLogo";
import { useAdminAccess } from "@/components/auth/useAdminAccess";

const START_YEAR = 2026;

export default function SiteFooter() {
  const x = useT2();
  const lang = useLang();
  const { data: session } = useSession();
  const { data: siteInfo } = useQuery({
    queryKey: ["site-info"],
    queryFn: () =>
      apiGet<{
        contactEmail: string | null;
        socials?: Partial<Record<string, string>>;
      }>("/api/site-info").catch(() => null),
  });
  const contactEmail = siteInfo?.contactEmail ?? null;
  // Social links come from Site Settings (BASIC, Social section).
  // Only filled ones render; empty means hidden.
  const allSocials: { key: string; label: [string, string]; icon: string }[] = [
    { key: "social_facebook_page", label: ["Facebook Page", "Facebook Page"], icon: "facebook" },
    { key: "social_facebook_group", label: ["Facebook গ্রুপ", "Facebook Group"], icon: "users" },
    { key: "social_youtube", label: ["YouTube", "YouTube"], icon: "youtube" },
    { key: "social_linkedin", label: ["LinkedIn", "LinkedIn"], icon: "linkedin" },
    { key: "social_telegram", label: ["Telegram", "Telegram"], icon: "send" },
    { key: "social_instagram", label: ["Instagram", "Instagram"], icon: "instagram" },
    { key: "social_x", label: ["X (Twitter)", "X (Twitter)"], icon: "x" },
  ];
  const socials = allSocials.filter((item) => siteInfo?.socials?.[item.key]);
  // The Admin footer link is only useful for admins; guests and
  // plain users never see it.
  const isAdmin = useAdminAccess();

  // Copyright range: static founding year through the current year.
  // Read on the client after mount so prerendering stays deterministic.
  const [currentYear, setCurrentYear] = useState(START_YEAR);
  useEffect(() => {
    const y = new Date().getFullYear();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (y !== START_YEAR) setCurrentYear(y);
  }, []);
  const yearBn =
    currentYear === START_YEAR
      ? num(START_YEAR, "bn")
      : `${num(START_YEAR, "bn")}–${num(currentYear, "bn")}`;
  const yearEn =
    currentYear === START_YEAR ? String(START_YEAR) : `${START_YEAR}–${currentYear}`;

  const columns: {
    title: [string, string];
    wide?: boolean;
    links: { href: string; label: [string, string] }[];
  }[] = [
    {
      title: ["মার্কেটপ্লেস", "Marketplace"],
      links: [
        { href: "/listings", label: ["পুরনো বই", "Used books"] },
        { href: "/post", label: ["বই পোস্ট করুন", "Post a book"] },
        { href: "/new-books", label: ["নতুন বই", "New books"] },
        { href: "/my-listings", label: ["আমার বিজ্ঞাপন", "My listings"] },
      ],
    },
    {
      title: ["হাতবদল", "HatBodol"],
      // Eight links: rendered as two balanced columns of four so
      // the footer is no taller than the four-link columns beside it.
      wide: true,
      links: [
        { href: "/#about", label: ["আমাদের সম্পর্কে", "About us"] },
        { href: "/#how", label: ["কীভাবে কাজ করে", "How it works"] },
        { href: "/safety", label: ["নিরাপত্তা", "Safety"] },
        { href: "/support", label: ["সহায়তা করুন", "Support us"] },
        { href: "/blog", label: ["ব্লগ", "Blog"] },
        { href: "/gallery", label: ["গ্যালারি", "Gallery"] },
        { href: "/privacy", label: ["গোপনীয়তা নীতি", "Privacy Policy"] },
        { href: "/terms", label: ["শর্তাবলি", "Terms & Conditions"] },
      ],
    },
    {
      title: ["শিক্ষার্থীদের জন্য", "For students"],
      links: [
        { href: "/proposals", label: ["প্রস্তাব", "Proposals"] },
        { href: "/profile#settings", label: ["ভাষা ও থিম", "Language & theme"] },
        { href: "/admin", label: ["প্রশাসন", "Admin"] },
        { href: "/login", label: ["লগইন", "Log in"] },
      ],
    },
  ];

  const trust: { icon: string; label: [string, string] }[] = [
    { icon: "ShieldCheck", label: ["অগ্রিম পেমেন্ট নেই", "No advance payment"] },
    { icon: "HandCoins", label: ["কোনো কমিশন নেই", "No commission"] },
    { icon: "Heart", label: ["অলাভজনক, স্বেচ্ছাসেবী পরিচালিত", "Non-profit, volunteer-run"] },
  ];

  return (
    <footer className="mt-12 border-t border-line bg-surface">
      <div className="container py-12 grid gap-10">
        <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-[1.1fr_0.7fr_1.4fr_0.8fr]">
          <div className="order-0 grid gap-3 content-start sm:col-span-2 lg:order-1 lg:col-span-1">
            <BrandLogo size={56} className="mb-1" />
            <p className="text-[14px] text-muted">
              {x(COMPANY.tagline[0], COMPANY.tagline[1])}
            </p>
            <div className="grid gap-1.5 mt-1">
              {contactEmail && (
                <a
                  href={`mailto:${contactEmail}`}
                  className="text-[13px] text-muted hover:text-accent inline-flex items-center gap-1.5 w-fit transition-colors"
                >
                  <Icon n="Mail" s={14} c="text-accent" />
                  {contactEmail}
                </a>
              )}
              <div className="text-[13px] text-muted inline-flex items-center gap-1.5">
                <Icon n="MapPin" s={14} c="text-accent" />
                {x(COMPANY.city[0], COMPANY.city[1])}
              </div>
            </div>
            {socials.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {socials.map((item) => (
                  <a
                    key={item.key}
                    href={siteInfo?.socials?.[item.key]}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={x(item.label[0], item.label[1])}
                    title={x(item.label[0], item.label[1])}
                    className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line px-3 text-[13px] font-medium text-muted hover:text-accent hover:border-accent transition-colors"
                  >
                    <SocialIcon name={item.icon} />
                    {x(item.label[0], item.label[1])}
                  </a>
                ))}
              </div>
            )}
          </div>

          {columns.map((col, index) => (
            <div
              key={col.title[0]}
              className={`grid gap-2.5 content-start ${
                col.wide
                  ? "order-3 sm:col-span-2 lg:order-3 lg:col-span-1"
                  : index === 0
                    ? "order-1 lg:order-2"
                    : "order-2 lg:order-4"
              }`}
            >
              <div className="font-semibold text-[14px]">
                {x(col.title[0], col.title[1])}
              </div>
              {col.wide ? (
                <div className="grid grid-cols-2 gap-x-6">
                  {[
                    { head: ["জানুন", "Explore"] as [string, string], links: col.links.slice(0, 4) },
                    { head: ["আরও", "More"] as [string, string], links: col.links.slice(4) },
                  ].map((subCol) => (
                    <div key={subCol.head[1]} className="grid gap-2.5 content-start">
                      <div className="text-[12px] font-semibold uppercase tracking-wide text-muted">
                        {x(subCol.head[0], subCol.head[1])}
                      </div>
                      {subCol.links.map((l) => (
                        <Link
                          key={l.href + l.label[0]}
                          href={l.href}
                          className="text-[14px] text-muted hover:text-accent w-fit transition-colors"
                        >
                          {x(l.label[0], l.label[1])}
                        </Link>
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid gap-2.5">
                  {col.links
                    .filter((l) => (l.href !== "/admin" || isAdmin) && (l.href !== "/login" || !session))
                    .map((l) => (
                      <Link
                        key={l.href + l.label[0]}
                        href={l.href}
                        className="text-[14px] text-muted hover:text-accent w-fit transition-colors"
                      >
                        {x(l.label[0], l.label[1])}
                      </Link>
                    ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {trust.map((t) => (
            <span
              key={t.icon}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface2 px-3 h-8 text-[12.5px] text-muted"
            >
              <Icon n={t.icon} s={14} c="text-accent" />
              {x(t.label[0], t.label[1])}
            </span>
          ))}
        </div>

        <div className="pt-6 border-t border-line flex flex-col md:flex-row md:items-center justify-between gap-x-6 gap-y-2 text-[13.5px] leading-relaxed text-ink">
          <span>
            © {lang === "bn" ? yearBn : yearEn}{" "}
            {x(COMPANY.name[0], COMPANY.name[1])}{" "}<span aria-hidden className="mx-1 text-muted">·</span>{" "}
            {x(
              "অলাভজনক, স্বেচ্ছাসেবী পরিচালিত। কোনো কমিশন নেই।",
              "Non-profit, volunteer-run. No commission.",
            )}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted">
            <Icon n="Code" s={15} c="text-accent" />
            {x("নির্মিত ও রক্ষণাবেক্ষণে", "Developed and maintained by")}{" "}
            <a
              href="https://mmsstudio-org.github.io"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-accent hover:underline"
            >
              MMS Studio
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
/** Brand glyphs as inline stroke SVGs (Lucide dropped brand icons).
 *  Telegram and the Facebook group reuse the shared Lucide set. */
function SocialIcon({ name }: { name: string }) {
  if (name === "users") return <Icon n="Users" s={18} />;
  const paths: Record<string, React.ReactNode> = {
    facebook: (
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    ),
    youtube: (
      <>
        <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
        <path d="m10 15 5-3-5-3z" />
      </>
    ),
    linkedin: (
      <>
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect x="2" y="9" width="4" height="12" />
        <circle cx="4" cy="4" r="2" />
      </>
    ),
    instagram: (
      <>
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </>
    ),
    x: <path d="M4 3h3.2l4.3 5.9L16.8 3H20l-6.9 8.2L20.4 21h-3.2l-4.7-6.4L7 21H3.8l7.4-8.8z" />,
    send: <path d="M21.9 4.4 19 19.1c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6 8.4-7.6c.4-.3-.1-.5-.6-.2L7.6 13.2 3.1 11.8c-1-.3-1-1 .2-1.4l17.5-6.8c.8-.3 1.5.2 1.1.8z" />,
  };
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {paths[name]}
    </svg>
  );
}
