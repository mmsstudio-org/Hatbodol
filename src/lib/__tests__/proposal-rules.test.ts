import test from "node:test";
import assert from "node:assert/strict";
import {
  proposalSendBlocker,
  normalizeDeclineReason,
  MAX_PROPOSALS_PER_LISTING,
  MAX_DECLINE_REASON_LENGTH,
} from "@/lib/proposal-rules";

test("proposalSendBlocker: a block is final and wins", () => {
  assert.equal(
    proposalSendBlocker({ blocked: true, totalCount: 9, hasActiveProposal: true }),
    "blocked",
  );
});

test("proposalSendBlocker: an active proposal is reported next", () => {
  assert.equal(
    proposalSendBlocker({ blocked: false, totalCount: 1, hasActiveProposal: true }),
    "duplicate_active",
  );
});

test("proposalSendBlocker: the cap applies last", () => {
  assert.equal(
    proposalSendBlocker({
      blocked: false,
      totalCount: MAX_PROPOSALS_PER_LISTING,
      hasActiveProposal: false,
    }),
    "cap",
  );
});

test("proposalSendBlocker: otherwise they can send", () => {
  assert.equal(
    proposalSendBlocker({ blocked: false, totalCount: 0, hasActiveProposal: false }),
    null,
  );
});

test("normalizeDeclineReason: blank becomes null", () => {
  assert.deepEqual(normalizeDeclineReason("   "), { reason: null });
  assert.deepEqual(normalizeDeclineReason(null), { reason: null });
});

test("normalizeDeclineReason: trims a valid reason", () => {
  assert.deepEqual(normalizeDeclineReason("  no thanks  "), { reason: "no thanks" });
});

test("normalizeDeclineReason: rejects over-long text", () => {
  const out = normalizeDeclineReason("x".repeat(MAX_DECLINE_REASON_LENGTH + 1));
  assert.ok("error" in out);
});

test("normalizeDeclineReason: rejects a non-string", () => {
  const out = normalizeDeclineReason(42);
  assert.ok("error" in out);
});
