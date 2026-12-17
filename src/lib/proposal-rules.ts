// HatBadal — proposal rules shared by server, client and smoke test.
// Pure functions only: re-proposal cap, duplicate guard, per-listing
// block, and decline-reason validation. The database checks live in
// src/lib/proposals.ts; this module decides what they mean.

/** Anti-spam cap: at most this many proposals from one buyer on one
 *  listing in total, declined ones included. */
export const MAX_PROPOSALS_PER_LISTING = 5;

/** Decline reason cap, after trimming. Empty means no reason. */
export const MAX_DECLINE_REASON_LENGTH = 300;

/** Meetup place and preferred time are stored label strings. */
export const MAX_MEETUP_POINT_LENGTH = 80;
export const MAX_PREFERRED_TIME_LENGTH = 100;

/** Statuses that count as an active proposal: while one exists the
 *  buyer cannot send another on the same listing. DECLINED and
 *  RELEASED proposals never bar a fresh proposal on their own. */
export const ACTIVE_PROPOSAL_STATUSES = [
  "PENDING",
  "ACCEPTED",
  "RESERVED",
] as const;

export type ProposalSendBlocker = "blocked" | "duplicate_active" | "cap";

/** Friendly bilingual message per blocker. The server returns the
 *  English text as `error` plus the code; the client shows the
 *  message in the active language. */
export const PROPOSAL_SEND_MESSAGES: Record<
  ProposalSendBlocker,
  [string, string]
> = {
  blocked: [
    "এই লিস্টিংয়ে আপনি আর প্রস্তাব পাঠাতে পারবেন না।",
    "You cannot send another proposal on this listing.",
  ],
  duplicate_active: [
    "এই লিস্টিংয়ে আপনার একটি প্রস্তাব ইতিমধ্যে চলমান আছে।",
    "You already have an active proposal on this listing.",
  ],
  cap: [
    "এই লিস্টিংয়ে প্রস্তাব পাঠানোর সীমা শেষ হয়েছে।",
    "You have reached the proposal limit for this listing.",
  ],
};

/**
 * Why a buyer cannot send a proposal on a listing, or null when
 * they can. Order matters: a block is final, an active proposal is
 * the most useful explanation, then the total cap.
 */
export function proposalSendBlocker(input: {
  blocked: boolean;
  totalCount: number;
  hasActiveProposal: boolean;
}): ProposalSendBlocker | null {
  if (input.blocked) return "blocked";
  if (input.hasActiveProposal) return "duplicate_active";
  if (input.totalCount >= MAX_PROPOSALS_PER_LISTING) return "cap";
  return null;
}

/**
 * Normalise a decline reason from a request body. Missing, null or
 * blank becomes null (no reason). A non-string or over-long reason
 * is an error the caller returns as 400.
 */
export function normalizeDeclineReason(
  raw: unknown,
): { reason: string | null } | { error: string } {
  if (raw === undefined || raw === null) return { reason: null };
  if (typeof raw !== "string") {
    return { error: "Decline reason must be text" };
  }
  const reason = raw.trim();
  if (!reason) return { reason: null };
  if (reason.length > MAX_DECLINE_REASON_LENGTH) {
    return {
      error: `Decline reason is too long (max ${MAX_DECLINE_REASON_LENGTH} characters)`,
    };
  }
  return { reason };
}
