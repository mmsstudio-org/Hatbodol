import test from "node:test";
import assert from "node:assert/strict";
import { parseSort, LISTING_SORTS } from "@/lib/listing-sort";

test("parseSort returns the default for unknown input", () => {
  assert.equal(parseSort(undefined), LISTING_SORTS[0]);
  assert.equal(parseSort(null), LISTING_SORTS[0]);
  assert.equal(parseSort("nonsense"), LISTING_SORTS[0]);
});

test("parseSort accepts a valid sort key", () => {
  for (const s of LISTING_SORTS) {
    assert.equal(parseSort(s), s);
  }
});
