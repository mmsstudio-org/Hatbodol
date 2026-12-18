// Home tutor section, after the books sections: heading, up to
// 6 available verified tutor cards, View all to /tutors, and a
// guardian CTA. Hidden when the module is OFF or no tutors.
"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useT2 } from "@/lib/i18n";
import { apiGet } from "@/lib/api";
import { isModuleOn, useModules } from "@/lib/modules-client";
import { Icon } from "@/components/ui";
import { TutorCard, type TutorCardData } from "@/components/tutors/tutor-ui";
import { SectionHead } from "./LandingParts";

export default function LandingTutors() {
  const x = useT2();
  const modules = useModules();
  const enabled = isModuleOn(modules, "tutors");
  const { data } = useQuery({
    queryKey: ["home-tutors"],
    queryFn: () =>
      apiGet<{ items: TutorCardData[]; total: number }>(
        "/api/tutors?available=1&perPage=6",
      ),
    enabled,
  });
  if (!enabled) return null;
  const tutors = (data?.items ?? []).filter((t) => t.verified).slice(0, 6);
  if (tutors.length === 0) return null;
  return (
    <section className="border-t border-line bg-surface">
      <div className="container py-10 md:py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionHead
            eyebrow={x("টিউটর", "Tutors")}
            title={x("যাচাইকৃত টিউটর", "Verified tutors")}
            sub={x(
              "বিষয়, ক্লাস আর এলাকা অনুযায়ী এখন নিচ্ছেন এমন টিউটর।",
              "Available verified tutors by subject, class and area.",
            )}
          />
          <Link
            href="/tutors"
            className="inline-flex items-center gap-1 text-accent font-semibold text-[14px]"
          >
            {x("সব টিউটর দেখুন", "View all tutors")}
            <Icon n="ArrowRight" s={16} />
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tutors.map((t) => (
            <TutorCard key={t.id} tutor={t} />
          ))}
        </div>
        <div className="mt-6 rounded-lg border border-line bg-bg p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[15px]">
            <b>{x("টিউটর খুঁজছেন?", "Looking for a tutor?")}</b>{" "}
            <span className="text-muted">
              {x(
                "চাহিদা পোস্ট করুন, মিলে যাওয়া টিউটরকে জানানো হবে।",
                "Post your requirement and matching tutors will be notified.",
              )}
            </span>
          </p>
          <Link
            href="/profile/guardian"
            className="inline-flex items-center h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold hover:bg-accent-h"
          >
            {x("টিউটর চেয়ে পোস্ট করুন", "Post tutor wanted")}
          </Link>
        </div>
      </div>
    </section>
  );
}
