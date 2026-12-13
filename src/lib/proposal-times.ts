// HatBodol — dynamic preferred-time options for the proposal modal.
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
