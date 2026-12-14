// HatBodol — proposal time options + meetup points smoke test.
// Pure functions only; this never touches the database or network.
// Run: npx tsx scripts/proposal-options-smoke.mts

import { proposalTimeOptions } from "@/lib/proposal-times";
import {
  MAX_PROPOSALS_PER_LISTING,
  normalizeDeclineReason,
  proposalSendBlocker,
} from "@/lib/proposal-rules";
import { toProposalMini } from "@/lib/shop";
import {
  DEFAULT_MEETUP_POINTS,
  meetupPointsJson,
  parseMeetupPoints,
  validateMeetupPoints,
} from "@/lib/meetup-points";

let checks = 0;
function expect(actual: unknown, expected: unknown, label: string) {
  checks += 1;
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) {
    throw new Error(`${label}:\n  expected ${e}\n  got      ${a}`);
  }
}

// Dhaka is UTC+6, so 09:34Z is 15:34 in Dhaka. Sunday 13 Dec 2026.
const sundayAfternoon = proposalTimeOptions(
  new Date("2026-12-13T09:34:00.000Z"),
);
expect(
  sundayAfternoon.map((o) => o.en),
  [
    "Today, Sunday 13 December, 6pm",
    "Tomorrow, Monday 14 December, 4pm",
    "Tomorrow, Monday 14 December, 6pm",
    "Friday 18 December, 10am",
  ],
  "Sunday 15:34 Dhaka, English",
);
expect(
  sundayAfternoon.map((o) => o.bn),
  [
    "আজ, রবিবার ১৩ ডিসেম্বর, সন্ধ্যা ৬টা",
    "কাল, সোমবার ১৪ ডিসেম্বর, বিকাল ৪টা",
    "কাল, সোমবার ১৪ ডিসেম্বর, সন্ধ্যা ৬টা",
    "শুক্রবার ১৮ ডিসেম্বর, সকাল ১০টা",
  ],
  "Sunday 15:34 Dhaka, Bangla",
);

// Sunday evening after 6pm: no today slot, never a past time, and
// the weekend option is the coming Friday with its date, not a
// bare "Saturday".
const sundayEvening = proposalTimeOptions(
  new Date("2026-12-13T13:30:00.000Z"), // 19:30 Dhaka
);
expect(
  sundayEvening.map((o) => o.en),
  [
    "Tomorrow, Monday 14 December, 4pm",
    "Tomorrow, Monday 14 December, 6pm",
    "Tuesday 15 December, 4pm",
    "Friday 18 December, 10am",
  ],
  "Sunday 19:30 Dhaka, no past today slot",
);

// Exactly 6pm: today 6pm must not be offered.
const atSix = proposalTimeOptions(new Date("2026-12-13T12:00:00.000Z"));
expect(
  atSix.some((o) => o.id.startsWith("2026-12-13")),
  false,
  "at 18:00 Dhaka no today slot",
);

// Morning: today next slot is 4pm.
const mondayMorning = proposalTimeOptions(
  new Date("2026-12-14T04:00:00.000Z"), // Mon 10:00 Dhaka
);
expect(
  mondayMorning[0].en,
  "Today, Monday 14 December, 4pm",
  "Monday morning today slot",
);

// Thursday evening: tomorrow is the Friday weekend morning.
const thursdayEvening = proposalTimeOptions(
  new Date("2026-12-17T13:00:00.000Z"), // Thu 19:00 Dhaka
);
expect(
  thursdayEvening.map((o) => o.en),
  [
    "Tomorrow, Friday 18 December, 10am",
    "Tomorrow, Friday 18 December, 4pm",
    "Tomorrow, Friday 18 December, 6pm",
    "Saturday 19 December, 4pm",
  ],
  "Thursday evening, Friday weekend morning",
);

// Friday morning before 10am: today is the weekend morning.
const fridayMorning = proposalTimeOptions(
  new Date("2026-12-18T02:00:00.000Z"), // Fri 08:00 Dhaka
);
expect(
  fridayMorning.map((o) => o.en),
  [
    "Today, Friday 18 December, 10am",
    "Today, Friday 18 December, 4pm",
    "Tomorrow, Saturday 19 December, 4pm",
    "Tomorrow, Saturday 19 December, 6pm",
  ],
  "Friday morning, weekend today",
);

// Saturday afternoon: weekend morning has passed, next is Friday.
const saturdayAfternoon = proposalTimeOptions(
  new Date("2026-12-19T09:34:00.000Z"), // Sat 15:34 Dhaka
);
expect(
  saturdayAfternoon.map((o) => o.en),
  [
    "Today, Saturday 19 December, 6pm",
    "Tomorrow, Sunday 20 December, 4pm",
    "Tomorrow, Sunday 20 December, 6pm",
    "Friday 25 December, 10am",
  ],
  "Saturday afternoon, next Friday",
);

// Month boundary: 31 Dec 2026 is a Thursday.
const monthEnd = proposalTimeOptions(
  new Date("2026-12-31T13:00:00.000Z"), // Thu 19:00 Dhaka
);
expect(
  monthEnd.map((o) => o.en),
  [
    "Tomorrow, Friday 1 January, 10am",
    "Tomorrow, Friday 1 January, 4pm",
    "Tomorrow, Friday 1 January, 6pm",
    "Saturday 2 January, 4pm",
  ],
  "month and year boundary",
);

// Meetup points: defaults, round trip, empty list stays empty,
// malformed stored values fall back to null (caller uses defaults).
expect(DEFAULT_MEETUP_POINTS.length, 4, "four default meetup points");
expect(
  parseMeetupPoints(meetupPointsJson(DEFAULT_MEETUP_POINTS)),
  DEFAULT_MEETUP_POINTS,
  "meetup points round trip",
);
expect(parseMeetupPoints("[]"), [], "empty list stays empty");
expect(parseMeetupPoints(""), null, "empty string is unset");
expect(parseMeetupPoints("not json"), null, "malformed is unset");
expect(parseMeetupPoints(undefined), null, "missing is unset");
expect(
  parseMeetupPoints(
    JSON.stringify([
      { bn: "  কলেজ গেট ", en: " College Gate " },
      { bn: "", en: "No Bangla" },
      { bn: "শুধু বাংলা", en: "" },
      "junk",
    ]),
  ),
  [{ bn: "কলেজ গেট", en: "College Gate" }],
  "parse trims and drops incomplete pairs",
);

// Settings-save validation: pairs required, caps enforced, empty ok.
expect(validateMeetupPoints("[]"), null, "empty list saves fine");
expect(
  validateMeetupPoints(meetupPointsJson(DEFAULT_MEETUP_POINTS)),
  null,
  "defaults save fine",
);
expect(
  typeof validateMeetupPoints(JSON.stringify([{ bn: "ক", en: "" }])),
  "string",
  "missing English label rejected",
);
expect(
  typeof validateMeetupPoints(
    JSON.stringify(
      Array.from({ length: 13 }, (_, i) => ({
        bn: `জায়গা ${i}`,
        en: `Place ${i}`,
      })),
    ),
  ),
  "string",
  "more than 12 points rejected",
);
expect(
  typeof validateMeetupPoints(
    JSON.stringify([{ bn: "ক".repeat(81), en: "Place" }]),
  ),
  "string",
  "over-long label rejected",
);

// Re-proposal rules: declined/released never bar; block, active
// proposal and the total cap do, in that order.
expect(
  proposalSendBlocker({ blocked: false, totalCount: 1, hasActiveProposal: false }),
  null,
  "one declined proposal may re-propose",
);
expect(
  proposalSendBlocker({ blocked: true, totalCount: 1, hasActiveProposal: false }),
  "blocked",
  "blocked buyer cannot re-propose",
);
expect(
  proposalSendBlocker({ blocked: false, totalCount: 1, hasActiveProposal: true }),
  "duplicate_active",
  "active proposal bars a second one",
);
expect(
  proposalSendBlocker({
    blocked: false,
    totalCount: MAX_PROPOSALS_PER_LISTING,
    hasActiveProposal: false,
  }),
  "cap",
  "cap of 5 total proposals",
);
expect(
  proposalSendBlocker({
    blocked: false,
    totalCount: MAX_PROPOSALS_PER_LISTING - 1,
    hasActiveProposal: false,
  }),
  null,
  "four total proposals may send a fifth",
);

// Decline reason: optional, trimmed, empty becomes null, cap held.
expect(normalizeDeclineReason(undefined), { reason: null }, "no reason");
expect(normalizeDeclineReason("   "), { reason: null }, "blank reason");
expect(
  normalizeDeclineReason("  দাম কম  "),
  { reason: "দাম কম" },
  "reason trimmed",
);
expect(
  "error" in normalizeDeclineReason("x".repeat(301)),
  true,
  "over-long reason rejected",
);
expect(
  "error" in normalizeDeclineReason(42),
  true,
  "non-text reason rejected",
);

// Proposal mini DTO carries the buyer photo, decline reason and
// block flag for seller views; photo falls back to null.
const mini = toProposalMini(
  {
    id: "p1",
    buyerId: "u1",
    offerPrice: 300,
    meetupPoint: "College Gate",
    preferredTime: "Today, Sunday 13 December, 6pm",
    note: "hi",
    contact: null,
    status: "DECLINED",
    declineReason: "দাম কম",
    createdAt: new Date("2026-12-13T09:34:00.000Z"),
    buyer: {
      id: "u1",
      name: "Rafi",
      firstName: "Rafi",
      image: "https://lh3.googleusercontent.com/a/photo",
      phoneVerifiedAt: null,
      confirmedDeals: 2,
    },
  },
  true,
);
expect(mini.buyerImage, "https://lh3.googleusercontent.com/a/photo", "buyer image in DTO");
expect(mini.declineReason, "দাম কম", "decline reason in DTO");
expect(mini.buyerBlocked, true, "block flag in DTO");

console.log(`proposal-options smoke: ${checks} checks passed`);
for (const o of sundayAfternoon) console.log(`  ${o.bn} | ${o.en}`);
