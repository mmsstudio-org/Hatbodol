import { test } from "node:test";
import assert from "node:assert/strict";
import { listingTimeLabel } from "../listing-time";

const now = new Date("2026-12-20T12:00:00Z").getTime();
const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();

test("listing time buckets", () => {
  assert.equal(listingTimeLabel(daysAgo(0), "bn", now), "আজ");
  assert.equal(listingTimeLabel(daysAgo(0), "en", now), "Today");
  assert.equal(listingTimeLabel(daysAgo(1), "bn", now), "এই সপ্তাহে");
  assert.equal(listingTimeLabel(daysAgo(6), "en", now), "This week");
  assert.equal(listingTimeLabel(daysAgo(7), "bn", now), "এই মাসে");
  assert.equal(listingTimeLabel(daysAgo(29), "en", now), "This month");
  assert.equal(listingTimeLabel(daysAgo(30), "bn", now), null);
  assert.equal(listingTimeLabel(daysAgo(90), "en", now), null);
});
