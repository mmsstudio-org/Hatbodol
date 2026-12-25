// HatBadal — shared tutor UI: types, salary line, status badge,
// tutor card and guardian post card. One language at a time,
// Bangla digits in BN mode, Taka component for amounts.
"use client";

import Link from "next/link";
import { useId } from "react";
import { formatLocation } from "@/lib/location-display";
import { num, useLang, useT2 } from "@/lib/i18n";
import {
  SALARY_MAX_BDT,
  SALARY_PRESETS_BDT,
  tutorClassLabel,
  tutorSubjectLabel,
} from "@/lib/tutors-shared";
import {
  Avatar,
  Badge,
  Field,
  Icon,
  Money,
  Switch,
} from "@/components/ui";

export interface TutorCardData {
  id: string;
  userId: string;
  name: string;
  image: string | null;
  subjects: string[];
  classes: string[];
  areas: {
    id: string;
    nameBn: string;
    nameEn: string;
    upazilaBn?: string | null;
    upazilaEn?: string | null;
    districtBn?: string | null;
    districtEn?: string | null;
  }[];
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
  isPublic: boolean;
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
  area: {
    id: string;
    nameBn: string;
    nameEn: string;
    upazilaBn?: string | null;
    upazilaEn?: string | null;
    districtBn?: string | null;
    districtEn?: string | null;
  } | null;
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

/** Area + upazila on cards, plus district on detail pages. */
export function areaLabel(
  a: {
    nameBn: string;
    nameEn: string;
    upazilaBn?: string | null;
    upazilaEn?: string | null;
    districtBn?: string | null;
    districtEn?: string | null;
  },
  lang: "bn" | "en",
  detail = false,
): string {
  return formatLocation(
    {
      areaBn: a.nameBn,
      areaEn: a.nameEn,
      upazilaBn: a.upazilaBn ?? null,
      upazilaEn: a.upazilaEn ?? null,
      districtBn: a.districtBn ?? null,
      districtEn: a.districtEn ?? null,
    },
    lang,
    detail,
  );
}

/** Areas grouped by upazila + district:
 *  "কাচিঝুলি, চরপাড়া (ময়মনসিংহ সদর, ময়মনসিংহ) · মাসকান্দা (…)"
 *  Duplicate upazila/district names shown once. */
export function groupedAreasLabel(
  areas: TutorCardData["areas"],
  lang: "bn" | "en",
): string {
  const groups = new Map<string, { names: string[]; suffix: string }>();
  for (const a of areas) {
    const name = lang === "bn" ? a.nameBn : a.nameEn;
    const upazila = lang === "bn" ? a.upazilaBn : a.upazilaEn;
    const district = lang === "bn" ? a.districtBn : a.districtEn;
    const suffixParts = [upazila, district].filter(
      (v, i, arr): v is string => Boolean(v) && arr.indexOf(v) === i && v !== name,
    );
    const key = suffixParts.join("|");
    const group = groups.get(key) ?? {
      names: [],
      suffix: suffixParts.join(", "),
    };
    if (!group.names.includes(name)) group.names.push(name);
    groups.set(key, group);
  }
  return [...groups.values()]
    .map((g) => (g.suffix ? `${g.names.join(", ")} (${g.suffix})` : g.names.join(", ")))
    .join(" · ");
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
    <article className="bg-surface border border-line rounded-lg p-4 grid gap-3 content-start h-full min-w-0">
      {/* Top layer: photo + name + verified/match. College,
          experience and the rest run full width below. */}
      <div className="flex items-center gap-3 min-w-0">
        <Avatar n={tutor.name} s={56} img={tutor.image} />
        <div className="flex-1 min-w-0 grid gap-0.5">
          <h3 className="font-bold leading-snug">
            <Link href={`/tutors/${tutor.id}`} className="hover:text-accent break-words">
              {tutor.name}
            </Link>
          </h3>
          {tutor.verified && (
            <span className="inline-flex items-center gap-1 text-accent text-[12px] font-semibold">
              <Icon n="BadgeCheck" s={15} />
              {x("যাচাইকৃত", "Verified")}
            </span>
          )}
        </div>
        {typeof tutor.score === "number" && (
          <Badge t="acc">
            {x(`মিল ${n(tutor.score)}%`, `${tutor.score}% match`)}
          </Badge>
        )}
      </div>
      <div className="grid gap-1 min-w-0">
          {(tutor.university || tutor.department) && (
            <p className="text-[13px] text-muted break-words">
              {[tutor.department, tutor.university].filter(Boolean).join(", ")}
            </p>
          )}
          <p className="text-[13px] text-muted break-words">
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
      <SubjectChips subjects={tutor.subjects} />
      <p className="text-[13px] text-muted flex flex-wrap gap-x-3 gap-y-1">
        <span>
          {tutor.classes.map((c) => tutorClassLabel(c, lang)).join(", ")}
        </span>
        <span className="inline-flex items-start gap-1 min-w-0">
          <span className="mt-0.5 shrink-0 inline-flex">
            <Icon n={tutor.online ? "Monitor" : "MapPin"} s={14} />
          </span>
          <span className="min-w-0 break-words">
            {tutor.online
              ? x("অনলাইন", "Online")
              : groupedAreasLabel(tutor.areas, lang) ||
                x("এলাকা দেওয়া নেই", "No area set")}
          </span>
        </span>
      </p>
      {tutor.note && (
        <p className="text-[14px] leading-relaxed line-clamp-2 break-words">{tutor.note}</p>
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
    <article className="bg-surface border border-line rounded-lg p-4 grid gap-3 content-start h-full min-w-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <Avatar n={post.guardianName} s={40} img={post.guardianImage} />
        <p className="flex-1 min-w-0 text-[13px] leading-snug">
          <span className="font-semibold break-words">{post.guardianName}</span>
          <span className="text-muted whitespace-nowrap">
            {" · "}
            {x(`সপ্তাহে ${n(post.daysPerWeek)} দিন`, `${post.daysPerWeek} day(s)/week`)}
          </span>
        </p>
        {typeof post.score === "number" && (
          <Badge t="acc">{x(`মিল ${n(post.score)}%`, `${post.score}% match`)}</Badge>
        )}
      </div>
      <h3 className="font-bold leading-snug text-[16px]">
        <Link href={`/tutors/wanted/${post.id}`} className="hover:text-accent break-words">
          {x(
            `${tutorClassLabel(post.classLevel, lang)}-এর জন্য টিউটর চাই`,
            `Tutor wanted for ${tutorClassLabel(post.classLevel, lang)}`,
          )}
        </Link>
      </h3>
      <SubjectChips subjects={post.subjects} />
      <p className="text-[13px] text-muted flex items-start gap-1.5 min-w-0">
        <span className="mt-0.5 shrink-0 inline-flex">
          <Icon n={post.online ? "Monitor" : "MapPin"} s={14} />
        </span>
        <span className="min-w-0 break-words">
          {post.online
            ? x("অনলাইন", "Online")
            : post.area
              ? areaLabel(post.area, lang)
              : x("এলাকা দেওয়া নেই", "No area set")}
        </span>
      </p>
      {post.note && <p className="text-[14px] leading-relaxed line-clamp-2 break-words">{post.note}</p>}
      <div className="mt-auto flex items-center justify-between gap-2 flex-wrap">
        <span className="inline-flex items-center rounded-full bg-accent-s text-accent px-2.5 py-1 font-bold text-[14px]">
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

/** Setting card: icon chip and label with a live on/off pill on
 *  top, switch at the right of the same row, hint below. The
 *  border and chip tint follow the state so on/off reads at a
 *  glance, in every theme. */
export function ToggleRow({
  label,
  hint,
  on,
  onChange,
  ariaLabel,
  loading,
  icon,
}: {
  label: string;
  hint?: string;
  on: boolean;
  onChange: (v: boolean) => void;
  ariaLabel: string;
  loading?: boolean;
  icon?: string;
}) {
  const x = useT2();
  return (
    <div
      className={`flex h-full flex-col gap-2 rounded-lg border px-3.5 py-3 transition-colors ${
        on ? "border-accent/50 bg-accent-s/40" : "border-line bg-surface2"
      }`}
    >
      <span className="flex items-center gap-2.5">
        {icon && (
          <span
            className={`grid size-9 shrink-0 place-items-center rounded-full border ${
              on
                ? "border-accent/40 bg-surface text-accent"
                : "border-line bg-surface text-muted"
            }`}
          >
            <Icon n={icon} s={17} />
          </span>
        )}
        <span className="min-w-0 flex-1 text-[14px] font-semibold leading-snug">
          {label}
        </span>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[13px] font-semibold ${
            on ? "bg-accent text-accent-c" : "bg-surface text-muted border border-line"
          }`}
        >
          {on ? x("চালু", "On") : x("বন্ধ", "Off")}
        </span>
        <Switch on={on} loading={loading} ariaLabel={ariaLabel} onChange={onChange} />
      </span>
      {hint && (
        <span className="text-[13px] text-muted leading-relaxed">{hint}</span>
      )}
    </div>
  );
}

/** Real upload button affordance: a styled label with hover and
 *  keyboard focus ring, hiding the bare file input. */
export function UploadButton({
  label,
  ariaLabel,
  onFile,
  disabled,
}: {
  label: string;
  ariaLabel: string;
  onFile: (file: File | undefined) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={
        disabled
          ? "inline-flex min-h-11 items-center gap-2 rounded-[6px] border border-line bg-surface px-4 text-[14px] font-semibold opacity-50"
          : "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[6px] border border-line bg-surface px-4 text-[14px] font-semibold transition-colors hover:border-accent hover:bg-accent-s focus-within:outline-2 focus-within:outline-accent"
      }
    >
      <Icon n="ImagePlus" s={17} />
      {label}
      <input
        type="file"
        accept="image/*"
        aria-label={ariaLabel}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );
}

/** Salary single input with preset suggestions (datalist).
 *  Custom amounts allowed: below 1,000 is fine, outside the
 *  1,000-30,000 preset range only warns, max 100,000 hard. */
export function SalaryField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const x = useT2();
  const lang = useLang();
  const listId = useId();
  const fmt = (v: number) => num(v.toLocaleString("en-US"), lang);
  const amount = Number(value);
  const outside =
    value.trim() !== "" &&
    Number.isFinite(amount) &&
    amount > 0 &&
    (amount < 1000 || amount > 30000);
  const overMax = Number.isFinite(amount) && amount > SALARY_MAX_BDT;
  return (
    <Field
      label={label}
      hint={x(
        `Preset থেকে বেছে নিন অথবা নিজে লিখুন। সর্বোচ্চ ${fmt(SALARY_MAX_BDT)} টাকা।`,
        `Pick a preset or type your own. Maximum ${fmt(SALARY_MAX_BDT)} BDT.`,
      )}
    >
      <span className="grid gap-2">
        <input
          className="h-11 w-full rounded-lg border border-line bg-surface px-3 text-[15px] outline-none focus:border-accent"
          inputMode="numeric"
          min={0}
          max={SALARY_MAX_BDT}
          list={listId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={label}
        />
        <datalist id={listId}>
          {SALARY_PRESETS_BDT.map((v) => (
            <option key={v} value={v} label={x(`${fmt(v)} টাকা`, `${fmt(v)} BDT`)} />
          ))}
        </datalist>
        {overMax ? (
          <span className="rounded-lg border border-bad-b bg-bad-s px-3 py-2 text-[13px] text-bad" role="alert">
            {x(
              `বেতন সর্বোচ্চ ${fmt(SALARY_MAX_BDT)} টাকা হতে পারে।`,
              `Salary can be at most ${fmt(SALARY_MAX_BDT)} BDT.`,
            )}
          </span>
        ) : outside ? (
          <span className="rounded-lg border border-warn-b bg-warn-s px-3 py-2 text-[13px] text-warn" role="status">
            {x(
              `এই পরিমাণটা সাধারণ ${fmt(1000)}-${fmt(30000)} টাকার বাইরে। আপনি কি নিশ্চিত? এভাবেই সেভ করা যাবে।`,
              `This is outside the usual ${fmt(1000)}-${fmt(30000)} BDT range. Are you sure? It can still be saved.`,
            )}
          </span>
        ) : null}
      </span>
    </Field>
  );
}
