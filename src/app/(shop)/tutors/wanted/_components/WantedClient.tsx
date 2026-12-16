// Public tutor-wanted posts (APPROVED only): filters + pagination.
"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { num, useLang, useT2 } from "@/lib/i18n";
import { apiGet } from "@/lib/api";
import { TUTOR_CLASSES, TUTOR_SUBJECTS } from "@/lib/tutors-shared";
import {
  Btn,
  Empty,
  Icon,
  NativeSelect,
  Pagination,
  SkeletonCardGrid,
  Switch,
} from "@/components/ui";
import { GuardianCard, type GuardianCardData } from "@/components/tutors/tutor-ui";

interface AreaOpt { id: string; nameBn: string; nameEn: string }

export default function WantedClient() {
  const x = useT2();
  const lang = useLang();
  const [subject, setSubject] = useState("");
  const [classLevel, setClassLevel] = useState("");
  const [area, setArea] = useState("");
  const [online, setOnline] = useState(false);
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilterCount =
    (subject ? 1 : 0) + (classLevel ? 1 : 0) + (area ? 1 : 0) + (online ? 1 : 0);
  const { data: areasData } = useQuery({
    queryKey: ["areas"],
    queryFn: () => apiGet<{ areas: AreaOpt[] }>("/api/areas").then((d) => (Array.isArray(d?.areas) ? d.areas : [])),
  });
  const params = new URLSearchParams({ page: String(page) });
  if (subject) params.set("subject", subject);
  if (classLevel) params.set("class", classLevel);
  if (area) params.set("area", area);
  if (online) params.set("online", "1");
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["guardian-posts", params.toString()],
    queryFn: () =>
      apiGet<{ items: GuardianCardData[]; total: number; totalPages: number }>(
        `/api/guardian-requests?${params.toString()}`,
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
            {x("টিউটর চাওয়া পোস্ট", "Tutor-wanted posts")}
          </h1>
          <p className="text-muted text-[15px]">
            {x(
              "অভিভাবকদের চাহিদা। টিউটর হলে আবেদন করুন।",
              "Guardian requests. Tutors can apply.",
            )}
          </p>
        </div>
        <span className="flex gap-2 flex-wrap">
          <Link href="/tutors" className="inline-flex items-center h-11 px-4 rounded-[6px] border border-line font-semibold hover:bg-surface2">
            {x("টিউটর খুঁজুন", "Find a tutor")}
          </Link>
          <Link href="/profile/guardian" className="inline-flex items-center h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold hover:bg-accent-h">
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
            <Icon n="ChevronDown" s={15} c={`transition-transform ${filtersOpen ? "rotate-180" : ""}`} />
          </button>
          <span className="flex items-center gap-2 text-[14px] ml-auto">
            {x("শুধু অনলাইন", "Online only")}
            <Switch on={online} ariaLabel={x("অনলাইন", "Online")} onChange={resetPage(setOnline)} />
          </span>
        </div>
        <div className={`${filtersOpen ? "grid" : "hidden"} lg:grid gap-2 grid-cols-2 lg:grid-cols-3`}>
          <NativeSelect
            value={subject}
            onChange={resetPage(setSubject)}
            ariaLabel={x("বিষয়", "Subject")}
            placeholder={x("সব বিষয়", "All subjects")}
            options={[
              { value: "", label: x("সব বিষয়", "All subjects") },
              ...TUTOR_SUBJECTS.map((s) => ({ value: s.key, label: lang === "bn" ? s.bn : s.en })),
            ]}
          />
          <NativeSelect
            value={classLevel}
            onChange={resetPage(setClassLevel)}
            ariaLabel={x("ক্লাস", "Class")}
            placeholder={x("সব ক্লাস", "All classes")}
            options={[
              { value: "", label: x("সব ক্লাস", "All classes") },
              ...TUTOR_CLASSES.map((c) => ({ value: c.key, label: lang === "bn" ? c.bn : c.en })),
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
        </div>
        <span className="hidden lg:flex items-center gap-2 text-[14px]">
          {x("শুধু অনলাইন", "Online only")}
          <Switch on={online} ariaLabel={x("অনলাইন", "Online")} onChange={resetPage(setOnline)} />
        </span>
      </div>
      {isPending ? (
        <SkeletonCardGrid cards={6} label={x("পোস্ট লোড হচ্ছে", "Loading posts")} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" />
      ) : isError || !data ? (
        <Empty
          icon="TriangleAlert"
          title={x("পোস্ট লোড হয়নি", "Posts did not load")}
          text={x("আবার চেষ্টা করুন।", "Please try again.")}
          action={<Btn size="sm" v="secondary" onClick={() => void refetch()}>{x("আবার চেষ্টা", "Retry")}</Btn>}
        />
      ) : data.items.length === 0 ? (
        <Empty
          icon="Users"
          title={x("কোনো পোস্ট নেই", "No posts yet")}
          text={x("প্রথম টিউটর চাওয়া পোস্টটি আপনিই করুন।", "Be the first to post tutor wanted.")}
          action={
            <Link href="/profile/guardian" className="text-accent font-semibold">
              {x("পোস্ট করুন", "Post now")}
            </Link>
          }
        />
      ) : (
        <>
          <p className="text-[13px] text-muted">
            {x(`মোট ${num(data.total, lang)}টি পোস্ট`, `${data.total} post(s)`)}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((p) => (
              <GuardianCard key={p.id} post={p} />
            ))}
          </div>
          <Pagination page={page} totalPages={data.totalPages} total={data.total} perPage={12} onChange={setPage} />
        </>
      )}
    </div>
  );
}
