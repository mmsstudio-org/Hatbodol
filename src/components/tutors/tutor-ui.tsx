// HatBodol — shared tutor UI: types, salary line, status badge,
// tutor card and guardian post card. One language at a time,
// Bangla digits in BN mode, Taka component for amounts.
"use client";

import Link from "next/link";
import { num, useLang, useT2 } from "@/lib/i18n";
import {
  tutorClassLabel,
  tutorSubjectLabel,
} from "@/lib/tutors-shared";
import { Avatar, Badge, Icon, Money } from "@/components/ui";

export interface TutorCardData {
  id: string;
  userId: string;
  name: string;
  image: string | null;
  subjects: string[];
  classes: string[];
  areas: { id: string; nameBn: string; nameEn: string }[];
  online: boolean;
  university: string | null;
  department: string | null;
  experienceYears: number;
  salaryMin: number;
  salaryMax: number;
  daysPerWeek: number;
  note: string;
  contactPublic: boolean;
  contactPhone: string | null;
  phoneVerified: boolean;
  isAvailable: boolean;
  status: string;
  expiresAt: string | null;
  verified: boolean;
  createdAt: string;
  score?: number;
}

export interface GuardianCardData {
  id: string;
  guardianId: string;
  guardianName: string;
  guardianImage: string | null;
  guardianPhone: string | null;
  classLevel: string;
  subjects: string[];
  area: { id: string; nameBn: string; nameEn: string } | null;
  online: boolean;
  salaryMin: number;
  salaryMax: number;
  daysPerWeek: number;
  note: string;
  status: string;
  expiresAt: string | null;
  createdAt: string;
  reviewNote?: string | null;
  resubmitCount?: number;
  score?: number;
}

export function SalaryLine({ min, max }: { min: number; max: number }) {
  const x = useT2();
  if (max <= 0 && min <= 0)
    return <span>{x("বেতন আলোচনা সাপেক্ষে", "Salary negotiable")}</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <Money v={min} />
      {max > min && (
        <>
          <span aria-hidden>–</span>
          <Money v={max} />
        </>
      )}
      <span className="text-muted">{x("/ মাস", "/ month")}</span>
    </span>
  );
}

export function TutorStatusBadge({ status }: { status: string }) {
  const x = useT2();
  const map: Record<string, [string, string, "acc" | "warn" | "bad" | "mute"]> = {
    ACTIVE: ["সক্রিয়", "Active", "acc"],
    PENDING: ["অপেক্ষমাণ", "Pending", "warn"],
    EXPIRED: ["মেয়াদ শেষ", "Expired", "bad"],
    REJECTED: ["প্রত্যাখ্যাত", "Rejected", "bad"],
    SUSPENDED: ["বন্ধ", "Suspended", "bad"],
    REVIEW: ["পর্যালোচনায়", "In review", "warn"],
    APPROVED: ["অনুমোদিত", "Approved", "acc"],
    CLOSED: ["বন্ধ", "Closed", "mute"],
  };
  const row = map[status] ?? [status, status, "mute" as const];
  return <Badge t={row[2]}>{x(row[0], row[1])}</Badge>;
}

export function SubjectChips({ subjects }: { subjects: string[] }) {
  const lang = useLang();
  return (
    <span className="flex flex-wrap gap-1.5">
      {subjects.map((s) => (
        <span
          key={s}
          className="rounded-full bg-accent-s text-accent px-2.5 py-1 text-[12.5px] font-medium"
        >
          {tutorSubjectLabel(s, lang)}
        </span>
      ))}
    </span>
  );
}

export function TutorCard({ tutor }: { tutor: TutorCardData }) {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);
  return (
    <article className="bg-surface border border-line rounded-lg p-4 grid gap-3 content-start h-full">
      <div className="flex items-start gap-3">
        <Avatar n={tutor.name} s={56} img={tutor.image} />
        <div className="flex-1 min-w-0">
          <h3 className="font-bold leading-snug flex items-center gap-1.5 flex-wrap">
            <Link href={`/tutors/${tutor.id}`} className="hover:text-accent">
              {tutor.name}
            </Link>
            {tutor.verified && (
              <span className="inline-flex items-center gap-1 text-accent text-[12px] font-semibold">
                <Icon n="BadgeCheck" s={15} />
                {x("যাচাইকৃত", "Verified")}
              </span>
            )}
          </h3>
          {(tutor.university || tutor.department) && (
            <p className="text-[13px] text-muted truncate">
              {[tutor.department, tutor.university].filter(Boolean).join(", ")}
            </p>
          )}
          <p className="text-[13px] text-muted">
            {tutor.experienceYears > 0
              ? x(
                  `${n(tutor.experienceYears)} বছরের অভিজ্ঞতা`,
                  `${tutor.experienceYears} year(s) experience`,
                )
              : x("নতুন টিউটর", "New tutor")}
            {" · "}
            {x(
              `সপ্তাহে ${n(tutor.daysPerWeek)} দিন`,
              `${tutor.daysPerWeek} day(s)/week`,
            )}
          </p>
        </div>
        {typeof tutor.score === "number" && (
          <Badge t="acc">
            {x(`মিল ${n(tutor.score)}%`, `${tutor.score}% match`)}
          </Badge>
        )}
      </div>
      <SubjectChips subjects={tutor.subjects} />
      <p className="text-[13px] text-muted flex flex-wrap gap-x-3 gap-y-1">
        <span>
          {tutor.classes.map((c) => tutorClassLabel(c, lang)).join(", ")}
        </span>
        <span className="inline-flex items-center gap-1">
          <Icon n={tutor.online ? "Monitor" : "MapPin"} s={14} />
          {tutor.online
            ? x("অনলাইন", "Online")
            : tutor.areas
                .map((a) => (lang === "bn" ? a.nameBn : a.nameEn))
                .join(", ") || x("এলাকা দেওয়া নেই", "No area set")}
        </span>
      </p>
      {tutor.note && (
        <p className="text-[14px] leading-relaxed line-clamp-2">{tutor.note}</p>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 flex-wrap">
        <span className="font-serif font-bold">
          <SalaryLine min={tutor.salaryMin} max={tutor.salaryMax} />
        </span>
        <span
          className={
            tutor.isAvailable
              ? "text-[13px] font-semibold text-accent"
              : "text-[13px] font-semibold text-muted"
          }
        >
          {tutor.isAvailable
            ? x("এখন নিচ্ছেন", "Available now")
            : x("এখন নিচ্ছেন না", "Not available")}
        </span>
      </div>
      <Link
        href={`/tutors/${tutor.id}`}
        className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold hover:bg-accent-h"
      >
        {x("প্রোফাইল দেখুন", "View profile")}
        <Icon n="ArrowRight" s={16} />
      </Link>
    </article>
  );
}

export function GuardianCard({ post }: { post: GuardianCardData }) {
  const x = useT2();
  const lang = useLang();
  const n = (v: number) => num(v, lang);
  return (
    <article className="bg-surface border border-line rounded-lg p-4 grid gap-3 content-start h-full">
      <div className="flex items-start gap-3">
        <Avatar n={post.guardianName} s={48} img={post.guardianImage} />
        <div className="flex-1 min-w-0">
          <h3 className="font-bold leading-snug">
            <Link href={`/tutors/wanted/${post.id}`} className="hover:text-accent">
              {x(
                `${tutorClassLabel(post.classLevel, lang)}-এর জন্য টিউটর চাই`,
                `Tutor wanted for ${tutorClassLabel(post.classLevel, lang)}`,
              )}
            </Link>
          </h3>
          <p className="text-[13px] text-muted">
            {post.guardianName}
            {" · "}
            {x(`সপ্তাহে ${n(post.daysPerWeek)} দিন`, `${post.daysPerWeek} day(s)/week`)}
          </p>
        </div>
        {typeof post.score === "number" && (
          <Badge t="acc">{x(`মিল ${n(post.score)}%`, `${post.score}% match`)}</Badge>
        )}
      </div>
      <SubjectChips subjects={post.subjects} />
      <p className="text-[13px] text-muted inline-flex items-center gap-1">
        <Icon n={post.online ? "Monitor" : "MapPin"} s={14} />
        {post.online
          ? x("অনলাইন", "Online")
          : post.area
            ? lang === "bn"
              ? post.area.nameBn
              : post.area.nameEn
            : x("এলাকা দেওয়া নেই", "No area set")}
      </p>
      {post.note && <p className="text-[14px] leading-relaxed line-clamp-2">{post.note}</p>}
      <div className="mt-auto flex items-center justify-between gap-2 flex-wrap">
        <span className="font-serif font-bold">
          <SalaryLine min={post.salaryMin} max={post.salaryMax} />
        </span>
        <Link
          href={`/tutors/wanted/${post.id}`}
          className="inline-flex items-center gap-1 text-accent font-semibold text-[14px]"
        >
          {x("বিস্তারিত", "Details")}
          <Icon n="ArrowRight" s={15} />
        </Link>
      </div>
    </article>
  );
}

export function ContactPhone({ phone }: { phone: string }) {
  const x = useT2();
  const lang = useLang();
  return (
    <span className="flex flex-wrap items-center gap-2">
      <a
        href={`tel:${phone}`}
        className="inline-flex items-center gap-2 h-11 px-4 rounded-[6px] bg-accent text-accent-c font-semibold"
      >
        <Icon n="Phone" s={16} />
        {x("কল করুন", "Call")} {num(phone, lang)}
      </a>
      <button
        type="button"
        onClick={() => void navigator.clipboard?.writeText(phone)}
        className="inline-flex items-center gap-2 h-11 px-3 rounded-[6px] border border-line font-semibold hover:bg-surface2 cursor-pointer"
      >
        <Icon n="Copy" s={15} />
        {x("কপি", "Copy")}
      </button>
    </span>
  );
}
