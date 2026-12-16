// Public tutor list: filters subject/class/area/online/salary,
// sort, pagination, shimmer skeleton, empty + error states.
"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { num, useLang, useT2 } from "@/lib/i18n";
import { apiGet } from "@/lib/api";
import {
  SALARY_OVER_FILTER_BDT,
  SALARY_PRESETS_BDT,
  TUTOR_CLASSES,
  TUTOR_SUBJECTS,
} from "@/lib/tutors-shared";
import {
  Btn,
  Empty,
  Icon,
  NativeSelect,
  Pagination,
  SkeletonCardGrid,
  Switch,
} from "@/components/ui";
import { TutorCard, type TutorCardData } from "@/components/tutors/tutor-ui";

interface AreaOpt { id: string; nameBn: string; nameEn: string }

export default function TutorsClient() {
  const x = useT2();
  const lang = useLang();
  const [subject, setSubject] = useState("");
  const [classLevel, setClassLevel] = useState("");
  const [area, setArea] = useState("");
  const [online, setOnline] = useState(false);
  // Default ON: guardians first see tutors taking tuition now;
  // turning it off shows everyone.
  const [available, setAvailable] = useState(true);
  const [salaryMax, setSalaryMax] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount =
    (subject ? 1 : 0) +
    (classLevel ? 1 : 0) +
    (area ? 1 : 0) +
    (salaryMax ? 1 : 0) +
    (online ? 1 : 0) +
    (!available ? 1 : 0);

  const { data: siteInfo } = useQuery({
    queryKey: ["site-info"],
    queryFn: () =>
      apiGet<{ emailNotificationsEnabled?: boolean }>("/api/site-info").catch(
        () => null,
      ),
  });
  const { data: areasData } = useQuery({
    queryKey: ["areas"],
    queryFn: () => apiGet<{ areas: AreaOpt[] }>("/api/areas").then((d) => (Array.isArray(d?.areas) ? d.areas : [])),
  });
  const params = new URLSearchParams({ page: String(page), sort });
  if (subject) params.set("subject", subject);
  if (classLevel) params.set("class", classLevel);
  if (area) params.set("area", area);
  if (online) params.set("online", "1");
  if (available) params.set("available", "1");
  if (salaryMax === "over")
    params.set("salaryMinAbove", String(SALARY_OVER_FILTER_BDT));
  else if (salaryMax) params.set("salaryMax", salaryMax);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["tutors", params.toString()],
    queryFn: () =>
      apiGet<{ items: TutorCardData[]; total: number; totalPages: number }>(
        `/api/tutors?${params.toString()}`,
      ),
  });

  const resetPage = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  return (
    <div className="container py-6 grid gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="font-serif font-bold text-[26px] md:text-[32px]">
            {x("টিউটর খুঁজুন", "Find a tutor")}
          </h1>
          <p className="text-muted text-[15px]">
            {x(
              "বিষয়, ক্লাস আর এলাকা অনুযায়ী যাচাইকৃত টিউটর।",
              "Verified tutors by subject, class and area.",
            )}
          </p>
        </div>
        <span className="flex gap-2 flex-wrap">
          <Link
            href="/tutors/wanted"
            className="inline-flex items-center h-11 px-4 rounded-[6px] border border-line font-semibold hover:bg-surface2"
          >
            {x("টিউটর চাওয়া পোস্ট", "Tutor-wanted posts")}
          </Link>
          <Link
            href="/profile/guardian"
            className="inline-flex items-center h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold hover:bg-accent-h"
          >
            {x("টিউটর চেয়ে পোস্ট করুন", "Post tutor wanted")}
          </Link>
        </span>
      </header>

      <div className="sticky top-14 z-20 bg-bg/95 backdrop-blur border border-line rounded-lg p-2.5 lg:p-3 grid gap-2.5 lg:gap-3">
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            className="inline-flex items-center gap-1.5 h-11 px-3 rounded-lg border border-line bg-surface text-[14px] font-semibold cursor-pointer shrink-0"
          >
            <Icon n="SlidersHorizontal" s={15} />
            {x("ফিল্টার", "Filter")}
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-accent text-accent-c text-[12px] font-bold">
                {num(activeFilterCount, lang)}
              </span>
            )}
            <Icon
              n="ChevronDown"
              s={15}
              c={`transition-transform ${filtersOpen ? "rotate-180" : ""}`}
            />
          </button>
          <span className="flex items-center gap-2 text-[14px] ml-auto">
            {x("এখন নিচ্ছেন", "Available now")}
            <Switch on={available} ariaLabel={x("উপলব্ধ", "Available")} onChange={resetPage(setAvailable)} />
          </span>
        </div>
        <div className={`${filtersOpen ? "grid" : "hidden"} lg:grid gap-2 grid-cols-2 lg:grid-cols-5`}>
          <NativeSelect
            value={subject}
            onChange={resetPage(setSubject)}
            ariaLabel={x("বিষয়", "Subject")}
            placeholder={x("সব বিষয়", "All subjects")}
            options={[
              { value: "", label: x("সব বিষয়", "All subjects") },
              ...TUTOR_SUBJECTS.map((s) => ({
                value: s.key,
                label: lang === "bn" ? s.bn : s.en,
              })),
            ]}
          />
          <NativeSelect
            value={classLevel}
            onChange={resetPage(setClassLevel)}
            ariaLabel={x("ক্লাস", "Class")}
            placeholder={x("সব ক্লাস", "All classes")}
            options={[
              { value: "", label: x("সব ক্লাস", "All classes") },
              ...TUTOR_CLASSES.map((c) => ({
                value: c.key,
                label: lang === "bn" ? c.bn : c.en,
              })),
            ]}
          />
          <NativeSelect
            value={area}
            onChange={resetPage(setArea)}
            ariaLabel={x("এলাকা", "Area")}
            placeholder={x("সব এলাকা", "All areas")}
            options={[
              { value: "", label: x("সব এলাকা", "All areas") },
              ...(Array.isArray(areasData) ? areasData : []).map((a) => ({
                value: a.id,
                label: lang === "bn" ? a.nameBn : a.nameEn,
              })),
            ]}
          />
          <NativeSelect
            value={salaryMax}
            onChange={resetPage(setSalaryMax)}
            ariaLabel={x("বাজেট", "Budget")}
            placeholder={x("যেকোনো বেতন", "Any salary")}
            options={[
              { value: "", label: x("যেকোনো বেতন", "Any salary") },
              ...SALARY_PRESETS_BDT.map((v) => ({
                value: String(v),
                label: x(
                  `সর্বোচ্চ ${num(v.toLocaleString("en-US"), lang)} টাকা`,
                  `Up to ${v.toLocaleString("en-US")} BDT`,
                ),
              })),
              {
                value: "over",
                label: x(
                  `${num(SALARY_OVER_FILTER_BDT.toLocaleString("en-US"), lang)} টাকার বেশি`,
                  `More than ${SALARY_OVER_FILTER_BDT.toLocaleString("en-US")} BDT`,
                ),
              },
            ]}
          />
          <NativeSelect
            value={sort}
            onChange={resetPage(setSort)}
            ariaLabel={x("সাজান", "Sort")}
            options={[
              { value: "newest", label: x("নতুন আগে", "Newest first") },
              { value: "salary_low", label: x("বেতন কম আগে", "Salary low first") },
              { value: "salary_high", label: x("বেতন বেশি আগে", "Salary high first") },
              { value: "experience", label: x("অভিজ্ঞতা বেশি আগে", "Most experienced") },
            ]}
          />
        </div>
        <div className={`${filtersOpen ? "flex" : "hidden"} lg:flex flex-wrap gap-x-6 gap-y-1`}>
          <span className="flex items-center gap-2 text-[14px]">
            {x("শুধু অনলাইন", "Online only")}
            <Switch on={online} ariaLabel={x("অনলাইন", "Online")} onChange={resetPage(setOnline)} />
          </span>
          <span className="hidden lg:flex items-center gap-2 text-[14px]">
            {x("এখন নিচ্ছেন", "Available now")}
            <Switch on={available} ariaLabel={x("উপলব্ধ", "Available")} onChange={resetPage(setAvailable)} />
          </span>
        </div>
      </div>

      {isPending ? (
        <SkeletonCardGrid
          cards={6}
          label={x("টিউটর লোড হচ্ছে", "Loading tutors")}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        />
      ) : isError || !data ? (
        <Empty
          icon="TriangleAlert"
          title={x("টিউটর লোড হয়নি", "Tutors did not load")}
          text={x("আবার চেষ্টা করুন।", "Please try again.")}
          action={<Btn size="sm" v="secondary" onClick={() => void refetch()}>{x("আবার চেষ্টা", "Retry")}</Btn>}
        />
      ) : data.items.length === 0 ? (
        <Empty
          icon="GraduationCap"
          title={x("কোনো টিউটর পাওয়া যায়নি", "No tutors found")}
          text={x(
            siteInfo?.emailNotificationsEnabled
              ? "ফিল্টার বদলে দেখুন, অথবা টিউটর চেয়ে পোস্ট করুন, মিলে যাওয়া টিউটরকে নোটিফিকেশন ও নিবন্ধিত ইমেইলে জানানো হবে।"
              : "ফিল্টার বদলে দেখুন, অথবা টিউটর চেয়ে পোস্ট করুন, মিলে যাওয়া টিউটরকে নোটিফিকেশন পাঠানো হবে।",
            siteInfo?.emailNotificationsEnabled
              ? "Try different filters, or post tutor wanted and matching tutors will be notified in-app and by email to their registered address."
              : "Try different filters, or post tutor wanted and matching tutors will get a notification.",
          )}
          action={
            <Link href="/profile/guardian" className="text-accent font-semibold">
              {x("টিউটর চেয়ে পোস্ট করুন", "Post tutor wanted")}
            </Link>
          }
        />
      ) : (
        <>
          <p className="text-[13px] text-muted">
            {x(`মোট ${num(data.total, lang)} জন টিউটর`, `${data.total} tutor(s)`)}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((t) => (
              <TutorCard key={t.id} tutor={t} />
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={data.totalPages}
            total={data.total}
            perPage={12}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}
