// HatBadal — dynamic preferred-time options for the proposal modal.
//
// Options are generated from the real calendar in Asia/Dhaka, never
// hardcoded: today next slot (when it is still ahead with a sensible
// lead time), tomorrow afternoon, tomorrow evening, and the upcoming
// weekend morning. The Bangladesh weekend is Friday and Saturday, so
// the weekend option is the next Friday or Saturday morning from
// today, with its date. When today has no slot left, a day-after
// afternoon fills the list so there are still about four choices.
// Every label carries the weekday and the date, so a stored
// preferredTime stays clear days later. Bangla labels use Bangla
// digits; English labels use English digits.
//
// This module is pure: pass `now` in to test any moment.

export interface ProposalTimeOption {
  /** Stable id, the Dhaka wall time as YYYY-MM-DDTHH:00. */
  id: string;
  bn: string;
  en: string;
  /** The actual moment as an ISO string, stored as preferredTimeAt. */
  at: string;
}

const WEEKDAY_BN = [
  "রবিবার",
  "সোমবার",
  "মঙ্গলবার",
  "বুধবার",
  "বৃহস্পতিবার",
  "শুক্রবার",
  "শনিবার",
];
const WEEKDAY_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTH_BN = [
  "জানুয়ারি",
  "ফেব্রুয়ারি",
  "মার্চ",
  "এপ্রিল",
  "মে",
  "জুন",
  "জুলাই",
  "আগস্ট",
  "সেপ্টেম্বর",
  "অক্টোবর",
  "নভেম্বর",
  "ডিসেম্বর",
];
const MONTH_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const bnNum = (n: number) =>
  String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

/** Minimum lead time for a slot offered today, in minutes. */
export const PROPOSAL_TIME_LEAD_MINUTES = 60;

interface DhakaNow {
  year: number;
  month: number; // 1-12
  day: number;
  weekday: number; // 0 Sunday .. 6 Saturday
  minutes: number; // minutes since Dhaka midnight
}

/** The calendar parts of `now` in Asia/Dhaka, whatever zone the
 *  device or server is in. */
function dhakaParts(now: Date): DhakaNow {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
    weekday: "short",
  }).formatToParts(now);
  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    get("weekday"),
  );
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    weekday,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

interface Slot {
  /** Days after today (Dhaka). */
  offset: number;
  hour: number;
}

function slotDate(today: DhakaNow, offset: number) {
  // UTC noon arithmetic on the Dhaka calendar date: adding whole
  // days can never slip across a month or year boundary wrongly.
  const d = new Date(
    Date.UTC(today.year, today.month - 1, today.day + offset, 12),
  );
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay(),
  };
}

function hourLabelBn(hour: number): string {
  if (hour === 10) return `সকাল ${bnNum(10)}টা`;
  if (hour === 16) return `বিকাল ${bnNum(4)}টা`;
  if (hour === 18) return `সন্ধ্যা ${bnNum(6)}টা`;
  return `${bnNum(hour)}টা`;
}

function hourLabelEn(hour: number): string {
  if (hour === 10) return "10am";
  if (hour === 16) return "4pm";
  if (hour === 18) return "6pm";
  return `${hour}:00`;
}

function toOption(today: DhakaNow, slot: Slot): ProposalTimeOption {
  const date = slotDate(today, slot.offset);
  const prefixBn =
    slot.offset === 0 ? "আজ, " : slot.offset === 1 ? "কাল, " : "";
  const prefixEn =
    slot.offset === 0 ? "Today, " : slot.offset === 1 ? "Tomorrow, " : "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    id: `${date.year}-${pad(date.month)}-${pad(date.day)}T${pad(slot.hour)}:00`,
    at: dhakaWallToIso(date.year, date.month, date.day, slot.hour, 0),
    bn: `${prefixBn}${WEEKDAY_BN[date.weekday]} ${bnNum(date.day)} ${MONTH_BN[date.month - 1]}, ${hourLabelBn(slot.hour)}`,
    en: `${prefixEn}${WEEKDAY_EN[date.weekday]} ${date.day} ${MONTH_EN[date.month - 1]}, ${hourLabelEn(slot.hour)}`,
  };
}

/**
 * About four preferred-time options for the moment `now`, in
 * chronological order, all in Asia/Dhaka and none in the past:
 * today next slot (4pm or 6pm, only with the lead time to spare),
 * tomorrow 4pm, tomorrow 6pm, and the upcoming Friday or Saturday
 * 10am. A day-after 4pm fills in when today has no slot left or the
 * weekend morning lands on a day already covered.
 */
export function proposalTimeOptions(now: Date = new Date()): ProposalTimeOption[] {
  const today = dhakaParts(now);
  const slots: Slot[] = [];

  // Today: the next of 4pm / 6pm that is still ahead by the lead.
  const todayHour = [16, 18].find(
    (h) => h * 60 - today.minutes >= PROPOSAL_TIME_LEAD_MINUTES,
  );
  if (todayHour !== undefined) slots.push({ offset: 0, hour: todayHour });

  // Tomorrow afternoon and evening.
  slots.push({ offset: 1, hour: 16 }, { offset: 1, hour: 18 });

  // Upcoming weekend morning: the next Friday (5) or Saturday (6)
  // from today. Today itself counts only while 10am is still ahead
  // by the lead time; otherwise the search moves to the next
  // weekend day, which can be the following Friday.
  for (let offset = 0; offset <= 7; offset += 1) {
    const weekday = (today.weekday + offset) % 7;
    if (weekday !== 5 && weekday !== 6) continue;
    if (
      offset === 0 &&
      10 * 60 - today.minutes < PROPOSAL_TIME_LEAD_MINUTES
    ) {
      continue;
    }
    slots.push({ offset, hour: 10 });
    break;
  }

  // Fillers, used only when the list above is short (late evening,
  // or the weekend morning fell on tomorrow and merged into it).
  slots.push(
    { offset: 2, hour: 16 },
    { offset: 2, hour: 18 },
    { offset: 3, hour: 16 },
  );

  const seen = new Set<string>();
  const unique = slots.filter((s) => {
    const key = `${s.offset}:${s.hour}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return unique
    .slice(0, 4)
    .sort((a, b) => a.offset - b.offset || a.hour - b.hour)
    .map((s) => toOption(today, s));
}


const pad2 = (n: number) => String(n).padStart(2, "0");

/** Asia/Dhaka is UTC+6 year round, so a Dhaka wall time converts
 *  to UTC by subtracting six hours. */
export function dhakaWallToIso(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): string {
  return new Date(
    Date.UTC(year, month - 1, day, hour - 6, minute),
  ).toISOString();
}

function dateInputValue(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/** Native date input bounds: Dhaka today through today + 30 days. */
export function preferredDateBounds(now: Date = new Date()): {
  min: string;
  max: string;
} {
  const today = dhakaParts(now);
  const max = slotDate(today, 30);
  return {
    min: dateInputValue(today.year, today.month, today.day),
    max: dateInputValue(max.year, max.month, max.day),
  };
}

function timeLabelBn(hour: number, minute: number): string {
  const period =
    hour < 5
      ? "রাত"
      : hour < 12
        ? "সকাল"
        : hour < 16
          ? "দুপুর"
          : hour < 18
            ? "বিকাল"
            : hour < 20
              ? "সন্ধ্যা"
              : "রাত";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return minute === 0
    ? `${period} ${bnNum(h12)}টা`
    : `${period} ${bnNum(h12)}:${bnNum(minute).padStart(2, "০")}`;
}

function timeLabelEn(hour: number, minute: number): string {
  const suffix = hour < 12 ? "am" : "pm";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return minute === 0
    ? `${h12}${suffix}`
    : `${h12}:${pad2(minute)}${suffix}`;
}

/** Stored preferred-time label for an actual moment, formatted
 *  like the suggestion chips: weekday, date and time in Dhaka. */
export function formatPreferredTimeLabel(
  at: Date,
  lang: "bn" | "en",
  now: Date = new Date(),
): string {
  const parts = dhakaParts(at);
  const today = dhakaParts(now);
  const atDay = Date.UTC(parts.year, parts.month - 1, parts.day);
  const todayDay = Date.UTC(today.year, today.month - 1, today.day);
  const offset = Math.round((atDay - todayDay) / 86_400_000);
  const hour = Math.floor(parts.minutes / 60);
  const minute = parts.minutes % 60;
  if (lang === "bn") {
    const prefix = offset === 0 ? "আজ, " : offset === 1 ? "কাল, " : "";
    return `${prefix}${WEEKDAY_BN[parts.weekday]} ${bnNum(parts.day)} ${MONTH_BN[parts.month - 1]}, ${timeLabelBn(hour, minute)}`;
  }
  const prefix = offset === 0 ? "Today, " : offset === 1 ? "Tomorrow, " : "";
  return `${prefix}${WEEKDAY_EN[parts.weekday]} ${parts.day} ${MONTH_EN[parts.month - 1]}, ${timeLabelEn(hour, minute)}`;
}

export type CustomPreferredTimeResult =
  | { at: string; bn: string; en: string }
  | { error: "missing" | "past_date" | "too_far" | "past_time" };

/** Validate a buyer-chosen Dhaka date + time. Date must be today
 *  through today + 30 days, and the moment must not be past. */
export function customPreferredTime(
  dateValue: string,
  timeValue: string,
  now: Date = new Date(),
): CustomPreferredTimeResult {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeValue);
  if (!dateMatch || !timeMatch) return { error: "missing" };
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    return { error: "missing" };
  }
  const bounds = preferredDateBounds(now);
  if (dateValue < bounds.min) return { error: "past_date" };
  if (dateValue > bounds.max) return { error: "too_far" };
  const at = dhakaWallToIso(year, month, day, hour, minute);
  if (new Date(at).getTime() <= now.getTime()) return { error: "past_time" };
  const atDate = new Date(at);
  return {
    at,
    bn: formatPreferredTimeLabel(atDate, "bn", now),
    en: formatPreferredTimeLabel(atDate, "en", now),
  };
}

/** Server-side range check for a submitted preferredTimeAt.
 *  A small grace covers clock skew and slow submits. */
export function validatePreferredTimeAt(
  at: Date,
  now: Date = new Date(),
): "past" | "too_far" | null {
  const ms = at.getTime();
  if (!Number.isFinite(ms)) return "past";
  if (ms < now.getTime() - 5 * 60 * 1000) return "past";
  if (ms > now.getTime() + 31 * 24 * 60 * 60 * 1000) return "too_far";
  return null;
}
