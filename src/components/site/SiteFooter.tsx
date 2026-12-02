"use client";

import Link from "next/link";
import { useT2 } from "@/lib/i18n";
import { AREAS, COMPANY } from "@/lib/data";
import { Icon } from "@/components/ui";

export default function SiteFooter() {
  const x = useT2();

  const columns: { title: [string, string]; links: { href: string; label: [string, string] }[] }[] = [
    {
      title: ["মার্কেটপ্লেস", "Marketplace"],
      links: [
        { href: "/listings", label: ["পুরনো বই", "Used books"] },
        { href: "/post", label: ["বই পোস্ট করুন", "Post a book"] },
        { href: "/new-books", label: ["নতুন বই (শীঘ্রই)", "New books (soon)"] },
        { href: "/my-listings", label: ["আমার বিজ্ঞাপন", "My listings"] },
      ],
    },
    {
      title: ["হাতবদল", "HatBodol"],
      links: [
        { href: "/#about", label: ["আমাদের সম্পর্কে", "About us"] },
        { href: "/#how", label: ["কীভাবে কাজ করে", "How it works"] },
        { href: "/#safety", label: ["নিরাপত্তা", "Safety"] },
        { href: "/support", label: ["সহায়তা করুন", "Support us"] },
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

  return (
    <footer className="mt-12 border-t border-line bg-surface">
      <div className="max-w-[1160px] mx-auto px-4 md:px-6 py-10 grid gap-8">
        <div className="grid gap-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="grid gap-3 content-start">
            <Link
              href="/"
              className="font-serif font-bold text-[22px] text-accent flex items-center gap-2"
            >
              <Icon n="Repeat2" s={24} />
              {x(COMPANY.name[0], COMPANY.name[1])}
            </Link>
            <p className="text-[14px] text-muted max-w-xs">
              {x(COMPANY.tagline[0], COMPANY.tagline[1])}
            </p>
            <div className="text-[13px] text-muted flex items-center gap-1.5">
              <Icon n="MapPin" s={14} c="text-accent" />
              {x(COMPANY.city[0], COMPANY.city[1])}
            </div>
            <div className="text-[13px] text-muted flex items-center gap-1.5">
              <Icon n="Mail" s={14} c="text-accent" />
              {COMPANY.email}
            </div>
          </div>

          {columns.map((col) => (
            <div key={col.title[0]} className="grid gap-2.5 content-start">
              <div className="font-semibold text-[14px]">
                {x(col.title[0], col.title[1])}
              </div>
              {col.links.map((l) => (
                <Link
                  key={l.href + l.label[0]}
                  href={l.href}
                  className="text-[14px] text-muted hover:text-accent w-fit"
                >
                  {x(l.label[0], l.label[1])}
                </Link>
              ))}
            </div>
          ))}
        </div>

        <div className="grid gap-2 pt-6 border-t border-line">
          <div className="text-[13px] text-muted flex items-center gap-1.5 flex-wrap">
            <Icon n="MapPinned" s={14} c="text-accent" />
            <span className="font-medium text-ink">
              {x("এলাকা:", "Areas:")}
            </span>
            {AREAS.map((a, i) => (
              <span key={a[1]}>
                {x(a[0], a[1])}
                {i < AREAS.length - 1 ? " ·" : ""}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
            <span>
              © {x("হাতবদল", "HatBodol")} ·{" "}
              {x(
                "অলাভজনক, স্বেচ্ছাসেবী পরিচালিত। কোনো কমিশন নেই।",
                "Non-profit, volunteer-run. No commission.",
              )}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Icon n="ShieldCheck" s={14} c="text-accent" />
              {x("অগ্রিম পেমেন্ট নেই", "No advance payment")}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
