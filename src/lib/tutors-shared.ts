// HatBadal — tutor module shared constants + pure helpers.
// Client-safe: no database imports. Subjects/classes are stored
// as keys; labels render in one language at a time.

export const TUTOR_SUBJECTS: { key: string; bn: string; en: string }[] = [
  { key: "bangla", bn: "বাংলা", en: "Bangla" },
  { key: "english", bn: "ইংরেজি", en: "English" },
  { key: "math", bn: "গণিত", en: "Mathematics" },
  { key: "physics", bn: "পদার্থবিজ্ঞান", en: "Physics" },
  { key: "chemistry", bn: "রসায়ন", en: "Chemistry" },
  { key: "biology", bn: "জীববিজ্ঞান", en: "Biology" },
  { key: "ict", bn: "ICT", en: "ICT" },
  { key: "general_science", bn: "সাধারণ বিজ্ঞান", en: "General Science" },
  { key: "accounting", bn: "হিসাববিজ্ঞান", en: "Accounting" },
  { key: "finance", bn: "ফাইন্যান্স", en: "Finance" },
  { key: "economics", bn: "অর্থনীতি", en: "Economics" },
  { key: "social_science", bn: "সমাজবিজ্ঞান", en: "Social Science" },
  { key: "arabic_quran", bn: "আরবি / কুরআন", en: "Arabic / Quran" },
  { key: "other", bn: "অন্যান্য", en: "Other" },
];

export const TUTOR_CLASSES: { key: string; bn: string; en: string }[] = [
  { key: "class_1_5", bn: "ক্লাস ১-৫", en: "Class 1-5" },
  { key: "class_6_8", bn: "ক্লাস ৬-৮", en: "Class 6-8" },
  { key: "class_9_10", bn: "ক্লাস ৯-১০ / SSC", en: "Class 9-10 / SSC" },
  { key: "hsc", bn: "HSC", en: "HSC" },
  { key: "admission", bn: "ভর্তি পরীক্ষা", en: "Admission" },
  { key: "university", bn: "বিশ্ববিদ্যালয়", en: "University" },
  { key: "job_prep", bn: "চাকরির প্রস্তুতি", en: "Job preparation" },
];

export const TUTOR_SUBJECT_KEYS = TUTOR_SUBJECTS.map((s) => s.key);
export const TUTOR_CLASS_KEYS = TUTOR_CLASSES.map((c) => c.key);

export function tutorSubjectLabel(key: string, lang: "bn" | "en"): string {
  const row = TUTOR_SUBJECTS.find((s) => s.key === key);
  return row ? (lang === "bn" ? row.bn : row.en) : key;
}

export function tutorClassLabel(key: string, lang: "bn" | "en"): string {
  const row = TUTOR_CLASSES.find((c) => c.key === key);
  return row ? (lang === "bn" ? row.bn : row.en) : key;
}

export interface TutorFeePackage {
  id?: string;
  key?: string | null;
  nameBn?: string;
  nameEn?: string;
  days: number;
  price: number;
  isActive?: boolean;
  sortOrder?: number;
}

/** Shipped defaults; the admin edits the live list in Site
 *  Admin > Tutors (table-backed). A price of 0 is a free promo. */
export function defaultTutorPackageKey(days: number): string {
  return `default-${days}`;
}

export const DEFAULT_TUTOR_PACKAGES: TutorFeePackage[] = [
  { key: defaultTutorPackageKey(30), nameBn: "১ মাস", nameEn: "1 month", days: 30, price: 100, isActive: true, sortOrder: 0 },
  { key: defaultTutorPackageKey(60), nameBn: "২ মাস", nameEn: "2 months", days: 60, price: 200, isActive: true, sortOrder: 1 },
  { key: defaultTutorPackageKey(90), nameBn: "৩ মাস", nameEn: "3 months", days: 90, price: 300, isActive: true, sortOrder: 2 },
];

export interface TutorPackageRowLite {
  id: string;
  key: string | null;
  days: number;
  nameBn: string;
  nameEn: string;
  createdAt: Date | string;
  grantCount: number;
}

export interface DefaultPackageCleanup {
  key: string;
  keeperId: string;
  duplicateIds: string[];
}

/** Plan duplicate-default cleanup (seed). A row counts as a
 *  shipped default when it carries the stable key, or when it
 *  is an older unkeyed row with the default days and name.
 *  Admin-made packages with other names are never touched.
 *  Keeper preference: already keyed, then most free-grant
 *  references, then oldest. Pure, unit-tested. */
export function planDefaultPackageCleanup(
  rows: TutorPackageRowLite[],
): DefaultPackageCleanup[] {
  const plan: DefaultPackageCleanup[] = [];
  for (const def of DEFAULT_TUTOR_PACKAGES) {
    const key = def.key ?? defaultTutorPackageKey(def.days);
    const candidates = rows.filter(
      (r) =>
        r.key === key ||
        (r.key === null &&
          r.days === def.days &&
          (r.nameBn === def.nameBn || r.nameEn === def.nameEn)),
    );
    if (candidates.length === 0) continue;
    const sorted = [...candidates].sort((a, b) => {
      const keyed = Number(b.key === key) - Number(a.key === key);
      if (keyed !== 0) return keyed;
      if (b.grantCount !== a.grantCount) return b.grantCount - a.grantCount;
      const byDate =
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (byDate !== 0) return byDate;
      return a.id.localeCompare(b.id);
    });
    plan.push({
      key,
      keeperId: sorted[0].id,
      duplicateIds: sorted.slice(1).map((r) => r.id),
    });
  }
  return plan;
}

export function parseTutorPackages(value: unknown): TutorFeePackage[] {
  let raw: unknown = value;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return [...DEFAULT_TUTOR_PACKAGES];
    }
  }
  if (!Array.isArray(raw)) return [...DEFAULT_TUTOR_PACKAGES];
  const out: TutorFeePackage[] = [];
  const seen = new Set<number>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const days = Math.floor(Number((item as { days?: unknown }).days));
    const price = Math.floor(Number((item as { price?: unknown }).price));
    if (!Number.isFinite(days) || days < 1 || days > 730) continue;
    if (!Number.isFinite(price) || price < 0 || price > 100000) continue;
    if (seen.has(days)) continue;
    seen.add(days);
    out.push({ days, price });
    if (out.length >= 10) break;
  }
  return out.length > 0
    ? out.sort((a, b) => a.days - b.days)
    : [...DEFAULT_TUTOR_PACKAGES];
}

export function tutorPackagesJson(packages: TutorFeePackage[]): string {
  return JSON.stringify(parseTutorPackages(packages));
}

export interface MatchInput {
  subjects: string[];
  classes: string[];
  areaIds: string[];
  online: boolean;
}

export interface GuardianMatchInput {
  subjects: string[];
  classLevel: string;
  areaId: string | null;
  online: boolean;
}

/** Match score 0-100: subject overlap is the strongest signal,
 *  then class, then area/online fit. Pure, unit-tested. */
export function tutorMatchScore(
  tutor: MatchInput,
  guardian: GuardianMatchInput,
): number {
  const subjectHits = guardian.subjects.filter((s) =>
    tutor.subjects.includes(s),
  ).length;
  const subjectScore =
    guardian.subjects.length === 0
      ? 20
      : Math.round((subjectHits / guardian.subjects.length) * 50);
  const classScore = tutor.classes.includes(guardian.classLevel) ? 30 : 0;
  let areaScore = 0;
  if (guardian.online && tutor.online) areaScore = 20;
  else if (guardian.areaId && tutor.areaIds.includes(guardian.areaId))
    areaScore = 20;
  else if (guardian.online || tutor.online) areaScore = 8;
  return Math.min(100, subjectScore + classScore + areaScore);
}

export function isTutorLive(status: string, expiresAt: Date | string | null): boolean {
  if (status !== "ACTIVE") return false;
  if (!expiresAt) return false;
  return new Date(expiresAt).getTime() > Date.now();
}

export function daysLeft(expiresAt: Date | string | null): number {
  if (!expiresAt) return 0;
  return Math.max(
    0,
    Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86400000),
  );
}

/** Expected-salary presets shown in tutor and guardian forms,
 *  up to 30,000 BDT/month. A custom amount can still be typed,
 *  validated to SALARY_MAX_BDT on the server. */
export const SALARY_PRESETS_BDT = [
  1000, 2000, 3000, 5000, 8000, 10000, 15000, 20000, 25000, 30000,
] as const;
export const SALARY_MAX_BDT = 100000;
/** Public filter band: tutors expecting more than this. */
export const SALARY_OVER_FILTER_BDT = 20000;

/** Admin tutors tabs, mirrored in the ?tab= URL param so deep
 *  links (for example from Telegram) open the right tab and
 *  browser back/forward moves between tabs. */
export const ADMIN_TUTOR_TABS = [
  "pending",
  "all",
  "guardian",
  "reports",
  "packages",
] as const;
export type AdminTutorTab = (typeof ADMIN_TUTOR_TABS)[number];

/** Valid tab values only; anything else falls back to the
 *  pending verification queue, which is also the default. */
export function parseAdminTutorTab(
  value: string | null | undefined,
): AdminTutorTab {
  return (ADMIN_TUTOR_TABS as readonly string[]).includes(value ?? "")
    ? (value as AdminTutorTab)
    : "pending";
}

/** Verification can only be approved from the pending queue and
 *  only when a document was actually submitted, so a tutor row
 *  in All tutors can never be approved by accident. */
export function canApproveTutorVerification(input: {
  tab: AdminTutorTab;
  verified: boolean;
  hasDocument: boolean;
}): boolean {
  return input.tab === "pending" && !input.verified && input.hasDocument;
}

/** A tutor photo URL sent without a fresh upload is trusted
 *  only when it is exactly the already-saved tutor photo or
 *  exactly the user's Google account image from the database.
 *  Drive and every other external link stay rejected; a new
 *  photo must come through the owned-upload path instead. */
export function isAcceptedTutorPhotoUrl(
  photoUrl: string | null,
  existingPhotoUrl: string | null,
  accountImageUrl: string | null,
): boolean {
  return Boolean(
    photoUrl &&
      (photoUrl === existingPhotoUrl || photoUrl === accountImageUrl),
  );
}
