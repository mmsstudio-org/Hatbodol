"use client";

import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { useLang, num } from "@/lib/i18n";
import { useHomeCopy, type HomeCopy } from "@/lib/home-copy-client";
import type { ReactNode } from "react";
import { Icon, LinkBtn, SkeletonInline } from "@/components/ui";
import { SectionHead } from "./LandingParts";

export default function LandingAbout({ copy }: { copy: HomeCopy }) {
  const c = useHomeCopy(copy);
  const lang = useLang();
  const n = (v: number) => num(v, lang);

  const { data: stats, isPending: statsLoading } = useQuery({
    queryKey: ["home-stats"],
    queryFn: () =>
      apiGet<{ students: number; areas: number }>("/api/home-stats"),
  });
  const { data: siteInfo, isPending: siteInfoLoading } = useQuery({
    queryKey: ["site-info"],
    queryFn: () => apiGet<{ contactEmail: string | null; showHomeStats?: boolean }>("/api/site-info").catch(() => null),
  });
  const summary = [1, 2, 3, 4].map((i) => c(`home_about_point_${i}`));
  // Same admin toggle as the hero stats: off hides the member and
  // area counts in this info card too.
  const showStats = siteInfo?.showHomeStats !== false;

  return (
    <section id="about" className="container py-10 md:py-14">
      <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-stretch">
        <div className="flex flex-col min-w-0">
          <SectionHead
            eyebrow={c("home_about_eyebrow")}
            title={c("home_about_title")}
          />
          <p className="text-[16px] text-muted mt-4 leading-relaxed">
            {c("home_about_body")}
          </p>
          <div className="mt-4 bg-accent-s rounded-lg p-4 flex gap-3">
            <Icon n="Target" c="text-accent shrink-0 mt-0.5" />
            <p className="text-[15px]">
              <span className="font-semibold">
                {c("home_about_mission_label")}
              </span>{" "}
              {c("home_about_mission")}
            </p>
          </div>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:mt-auto lg:pt-5">
            {summary.map((point) => (
              <li key={point} className="flex items-start gap-2 text-[14px]">
                <Icon n="CircleCheck" s={17} c="text-accent shrink-0 mt-0.5" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-surface border border-line rounded-lg p-5 flex flex-col gap-3 h-full min-w-0">
          <div className="flex items-center gap-2 font-semibold">
            <Icon n="Info" s={18} c="text-accent" />
            {c("home_about_info_title")}
          </div>
          {(
            [
              ["Building2", c("home_about_org_label"), c("home_about_org_value")],
              ["MapPinned", c("home_about_base_label"), c("home_about_base_value")],
              ...(showStats
                ? [
              [
                "Users",
                c("home_about_community_label"),
                stats ? (
                  `${n(stats.students)} ${c("home_about_students_suffix")}`
                ) : statsLoading ? (
                  <SkeletonInline className="h-4 w-28" />
                ) : (
                  c("home_about_no_data")
                ),
              ],
              [
                "MapPin",
                c("home_about_areas_label"),
                stats ? (
                  `${n(stats.areas)} ${c("home_about_areas_suffix")}`
                ) : statsLoading ? (
                  <SkeletonInline className="h-4 w-20" />
                ) : (
                  c("home_about_no_data")
                ),
              ],
                  ] as const
                : []),
              ...(siteInfo?.contactEmail
                ? [["Mail", c("home_about_contact_label"), siteInfo.contactEmail] as const]
                : siteInfoLoading
                  ? [["Mail", c("home_about_contact_label"), <SkeletonInline key="contact" className="h-4 w-40" />] as const]
                  : []),
              ["HandCoins", c("home_about_model_label"), c("home_about_model_value")],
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
              <span className="text-[14px] font-medium min-w-0 break-words">
                {value}
              </span>
            </div>
          ))}
          <div className="mt-auto pt-2"><LinkBtn href="/support" v="secondary" icon="HandCoins" full>
              {c("home_support_cta")}
            </LinkBtn>
          </div>
        </div>
      </div>
    </section>
  );
}
