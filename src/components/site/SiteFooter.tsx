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
    queryFn: () => apiGet<{ contactEmail: string | null }>("/api/site-info").catch(() => null),
  });
  const contactEmail = siteInfo?.contactEmail ?? null;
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
        { href: "/settings", label: ["ভাষা ও থিম", "Language & theme"] },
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
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.75fr_1.55fr_0.85fr]">
          <div className="order-0 grid gap-3 content-start sm:col-span-2 lg:order-1 lg:col-span-1">
            <BrandLogo size={56} className="mb-1" />
            <p className="text-[14px] text-muted max-w-xs">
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
              <div
                className={
                  col.wide
                    ? "grid grid-cols-2 gap-x-6 gap-y-2.5"
                    : "grid gap-2.5"
                }
              >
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

        <div className="pt-6 border-t border-line flex flex-col md:flex-row md:items-center justify-between gap-3 text-[12.5px] text-muted">
          <span>
            © {lang === "bn" ? yearBn : yearEn}{" "}
            {x(COMPANY.name[0], COMPANY.name[1])} ·{" "}
            {x(
              "অলাভজনক, স্বেচ্ছাসেবী পরিচালিত। কোনো কমিশন নেই।",
              "Non-profit, volunteer-run. No commission.",
            )}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Icon n="Code" s={14} c="text-accent" />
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