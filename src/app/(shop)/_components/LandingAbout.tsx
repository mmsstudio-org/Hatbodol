"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useLang, useT2, num } from "@/lib/i18n";
import { COMPANY } from "@/lib/data";
import type { ReactNode } from "react";
import { Icon, LinkBtn, SkeletonInline } from "@/components/ui";
import { SectionHead } from "./LandingParts";

export default function LandingAbout() {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  const { data: stats, isPending: statsLoading } = useQuery({
    queryKey: ["home-stats"],
    queryFn: () =>
      apiGet<{ students: number; areas: number }>("/api/home-stats"),
  });
  const { data: siteInfo, isPending: siteInfoLoading } = useQuery({
    queryKey: ["site-info"],
    queryFn: () => apiGet<{ contactEmail: string | null }>("/api/site-info").catch(() => null),
  });
  const summary: [string, string][] = [
    ["ময়মনসিংহকেন্দ্রিক স্থানীয় বোর্ড।", "Mymensingh-focused local board."],
    ["অলাভজনক, স্বেচ্ছাসেবী পরিচালিত।", "Non-profit and volunteer-run."],
    ["কোনো কমিশন বা অগ্রিম নেই।", "No commission and no advance payment."],
    ["ফোন যাচাই ও রিপোর্ট ব্যবস্থা।", "Phone verification and reporting."],
  ];

  return (
    <section id="about" className="container py-12 md:py-16">
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-start">
        <div>
          <SectionHead
            eyebrow={x("আমাদের সম্পর্কে", "About us")}
            title={x("হাতবদল কী?", "What is HatBodol?")}
          />
          <p className="text-[16px] text-muted mt-4 leading-relaxed">
            {x(COMPANY.about[0], COMPANY.about[1])}
          </p>
          <div className="mt-4 bg-accent-s rounded-lg p-4 flex gap-3">
            <Icon n="Target" c="text-accent shrink-0 mt-0.5" />
            <p className="text-[15px]">
              <span className="font-semibold">
                {x("আমাদের লক্ষ্য:", "Our mission:")}
              </span>{" "}
              {x(COMPANY.mission[0], COMPANY.mission[1])}
            </p>
          </div>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {summary.map(([bn, en]) => (
              <li key={en} className="flex items-start gap-2 text-[14px]">
                <Icon n="CircleCheck" s={17} c="text-accent shrink-0 mt-0.5" />
                {x(bn, en)}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-surface border border-line rounded-lg p-5 grid gap-3 content-start">
          <div className="flex items-center gap-2 font-semibold">
            <Icon n="Info" s={18} c="text-accent" />
            {x("আমাদের তথ্য", "Our information")}
          </div>
          {(
            [
              ["Building2", x("প্রতিষ্ঠান", "Organisation"), x("হাতবদল", "HatBodol")],
              ["MapPinned", x("কেন্দ্র", "Base"), x(COMPANY.city[0], COMPANY.city[1])],
              [
                "Users",
                x("সম্প্রদায়", "Community"),
                stats ? (
                  `${n(stats.students)} ${x("শিক্ষার্থী", "students")}`
                ) : statsLoading ? (
                  <SkeletonInline className="h-4 w-28" />
                ) : (
                  x("তথ্য নেই", "No data")
                ),
              ],
              [
                "MapPin",
                x("এলাকা", "Areas"),
                stats ? (
                  `${n(stats.areas)} ${x("টি", "areas")}`
                ) : statsLoading ? (
                  <SkeletonInline className="h-4 w-20" />
                ) : (
                  x("তথ্য নেই", "No data")
                ),
              ],
              ...(siteInfo?.contactEmail
                ? [["Mail", x("যোগাযোগ", "Contact"), siteInfo.contactEmail] as const]
                : siteInfoLoading
                  ? [["Mail", x("যোগাযোগ", "Contact"), <SkeletonInline key="contact" className="h-4 w-40" />] as const]
                  : []),
              ["HandCoins", x("মডেল", "Model"), x("অলাভজনক · অনুদানভিত্তিক", "Non-profit · donation based")],
            ] as readonly (readonly [string, string, ReactNode])[]
          ).map(([ic, label, value]) => (
            <div
              key={label}
              className="flex items-center gap-3 py-2 border-b border-dashed border-line last:border-0"
            >
              <Icon n={ic} s={17} c="text-accent shrink-0" />
              <span className="text-[13px] text-muted w-24 shrink-0">
                {label}
              </span>
              <span className="text-[14px] font-medium min-w-0 truncate">
                {value}
              </span>
            </div>
          ))}
          <LinkBtn href="/support" v="secondary" icon="HandCoins" full>
            {x("সহায়তা করুন", "Support HatBodol")}
          </LinkBtn>
        </div>
      </div>
    </section>
  );
}
