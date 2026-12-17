// HatBadal — shared guards + validation for tutor API routes.

import { auth } from "@/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { tutorsEnabled } from "@/lib/tutors";
import {
  SALARY_MAX_BDT,
  TUTOR_CLASS_KEYS,
  TUTOR_SUBJECT_KEYS,
} from "@/lib/tutors-shared";

export function tutorErr(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

/** Module OFF hides the whole module, API included. */
export async function tutorModuleGate(): Promise<Response | null> {
  if (await tutorsEnabled()) return null;
  return tutorErr(
    "টিউটর বিভাগ এখনো চালু হয়নি / The tutor section is not live yet",
    404,
  );
}

export async function tutorSessionUser(): Promise<{
  id: string;
  name: string | null;
  email: string | null;
} | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    name: session.user.name ?? null,
    email: session.user.email ?? null,
  };
}

export async function tutorRateLimit(
  request: Request,
  userId: string | null,
): Promise<Response | null> {
  return enforceRateLimit({
    bucket: "tutor_action",
    request,
    userId,
    userLimitKey: "rate_limit_tutor_user_per_hour",
    ipLimitKey: "rate_limit_tutor_ip_per_hour",
    failClosed: true,
  });
}

export function cleanKeys(value: unknown, allowed: string[], max: number): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const v of value) {
    if (typeof v === "string" && allowed.includes(v) && !out.includes(v)) {
      out.push(v);
    }
    if (out.length >= max) break;
  }
  return out;
}

export function cleanSubjects(value: unknown): string[] {
  return cleanKeys(value, TUTOR_SUBJECT_KEYS, 8);
}

export function cleanClasses(value: unknown): string[] {
  return cleanKeys(value, TUTOR_CLASS_KEYS, 7);
}

export function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function cleanInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** Salary range shared by tutor and guardian inputs. Presets go
 *  to 30,000; a typed amount is accepted up to 100,000 and
 *  anything above is rejected, never silently clamped. */
export function parseSalaryRange(
  body: Record<string, unknown>,
): { ok: true; salaryMin: number; salaryMax: number } | { ok: false; error: string } {
  const rawMin = Number(body.salaryMin ?? 0);
  const rawMax = Number(body.salaryMax ?? 0);
  if (
    !Number.isFinite(rawMin) ||
    !Number.isFinite(rawMax) ||
    rawMin < 0 ||
    rawMax < 0 ||
    rawMin > SALARY_MAX_BDT ||
    rawMax > SALARY_MAX_BDT
  )
    return {
      ok: false,
      error: "বেতন সর্বোচ্চ ১০০০০০ টাকা হতে পারে / Salary can be at most 100000 BDT",
    };
  const salaryMin = Math.floor(rawMin);
  const salaryMax = Math.floor(rawMax);
  if (salaryMax > 0 && salaryMin > salaryMax)
    return {
      ok: false,
      error: "বেতনের সর্বনিম্ন সর্বোচ্চের বেশি হতে পারে না / Minimum salary cannot exceed maximum",
    };
  return { ok: true, salaryMin, salaryMax };
}

export interface TutorProfileInput {
  subjects: string[];
  classes: string[];
  areaIds: string[];
  online: boolean;
  university: string | null;
  department: string | null;
  experienceYears: number;
  salaryMin: number;
  salaryMax: number;
  daysPerWeek: number;
  note: string;
  photoUrl: string | null;
  photoStorageKey: string | null;
  contactPublic: boolean;
  isAvailable: boolean;
  isPublic: boolean;
}

export function parseTutorProfileInput(
  body: Record<string, unknown>,
): { ok: true; data: TutorProfileInput } | { ok: false; error: string } {
  const subjects = cleanSubjects(body.subjects);
  const classes = cleanClasses(body.classes);
  if (subjects.length === 0)
    return { ok: false, error: "কমপক্ষে একটি বিষয় বেছে নিন / Choose at least one subject" };
  if (classes.length === 0)
    return { ok: false, error: "কমপক্ষে একটি ক্লাস বেছে নিন / Choose at least one class" };
  const areaIds = Array.isArray(body.areaIds)
    ? [...new Set(body.areaIds.filter((v): v is string => typeof v === "string" && v.length > 0))]
    : [];
  if (areaIds.length > 10)
    return { ok: false, error: "সর্বোচ্চ ১০টি এলাকা / At most 10 areas" };
  const online = body.online === true;
  if (!online && areaIds.length === 0)
    return {
      ok: false,
      error: "এলাকা বেছে নিন অথবা অনলাইন চালু করুন / Choose an area or turn on online",
    };
  const salary = parseSalaryRange(body);
  if (!salary.ok) return salary;
  const { salaryMin, salaryMax } = salary;
  const note = cleanText(body.note, 500);
  if (typeof body.note === "string" && body.note.trim().length > 500)
    return { ok: false, error: "নোট সর্বোচ্চ ৫০০ অক্ষর / Note is at most 500 characters" };
  // Phone numbers never go in free text (privacy rule).
  if (/(?:\+?880|0)1[3-9]\d{8}/.test(note.replace(/[\s-]/g, "")))
    return {
      ok: false,
      error: "নোটে ফোন নম্বর দেওয়া যাবে না / Do not put a phone number in the note",
    };
  if (typeof body.university === "string" && body.university.trim().length > 120)
    return { ok: false, error: "বিশ্ববিদ্যালয় সর্বোচ্চ ১২০ অক্ষর / University is at most 120 characters" };
  if (typeof body.department === "string" && body.department.trim().length > 120)
    return { ok: false, error: "বিভাগ সর্বোচ্চ ১২০ অক্ষর / Department is at most 120 characters" };
  const expRaw = Number(body.experienceYears ?? 0);
  if (!Number.isFinite(expRaw) || expRaw < 0 || expRaw > 60)
    return { ok: false, error: "অভিজ্ঞতা সর্বোচ্চ ৬০ বছর / Experience is at most 60 years" };
  if (typeof body.photoUrl === "string" && body.photoUrl.trim().length > 1000)
    return { ok: false, error: "ছবির লিংক অনেক লম্বা / Photo link is too long" };
  const photoUrl = cleanText(body.photoUrl, 1000) || null;
  if (
    photoUrl &&
    !/^https:\/\//.test(photoUrl)
  )
    return { ok: false, error: "ছবির লিংক ঠিক নয় / Photo link is not valid" };
  return {
    ok: true,
    data: {
      subjects,
      classes,
      areaIds,
      online,
      university: cleanText(body.university, 120) || null,
      department: cleanText(body.department, 120) || null,
      experienceYears: cleanInt(body.experienceYears, 0, 60, 0),
      salaryMin,
      salaryMax,
      daysPerWeek: cleanInt(body.daysPerWeek, 1, 7, 3),
      note,
      photoUrl,
      photoStorageKey: cleanText(body.photoStorageKey, 300) || null,
      contactPublic: body.contactPublic === true,
      isAvailable: body.isAvailable !== false,
      isPublic: body.isPublic !== false,
    },
  };
}

export interface GuardianInput {
  classLevel: string;
  subjects: string[];
  areaId: string | null;
  online: boolean;
  salaryMin: number;
  salaryMax: number;
  daysPerWeek: number;
  note: string;
}

export function parseGuardianInput(
  body: Record<string, unknown>,
): { ok: true; data: GuardianInput } | { ok: false; error: string } {
  const classLevel = cleanText(body.classLevel, 40);
  if (!TUTOR_CLASS_KEYS.includes(classLevel))
    return { ok: false, error: "ক্লাস বেছে নিন / Choose a class" };
  const subjects = cleanSubjects(body.subjects);
  if (subjects.length === 0)
    return { ok: false, error: "কমপক্ষে একটি বিষয় বেছে নিন / Choose at least one subject" };
  const online = body.online === true;
  const areaId = cleanText(body.areaId, 60) || null;
  if (!online && !areaId)
    return {
      ok: false,
      error: "এলাকা বেছে নিন অথবা অনলাইন চালু করুন / Choose an area or turn on online",
    };
  const salary = parseSalaryRange(body);
  if (!salary.ok) return salary;
  const { salaryMin, salaryMax } = salary;
  if (typeof body.note === "string" && body.note.trim().length > 200)
    return { ok: false, error: "নোট সর্বোচ্চ ২০০ অক্ষর / Note is at most 200 characters" };
  const note = cleanText(body.note, 200);
  if (/(?:\+?880|0)1[3-9]\d{8}/.test(note.replace(/[\s-]/g, "")))
    return {
      ok: false,
      error: "নোটে ফোন নম্বর দেওয়া যাবে না / Do not put a phone number in the note",
    };
  return {
    ok: true,
    data: {
      classLevel,
      subjects,
      areaId,
      online,
      salaryMin,
      salaryMax,
      daysPerWeek: cleanInt(body.daysPerWeek, 1, 7, 3),
      note,
    },
  };
}
