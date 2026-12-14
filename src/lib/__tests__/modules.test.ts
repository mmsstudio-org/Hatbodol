import assert from "node:assert/strict";
import test from "node:test";
import {
  LISTING_MODULE_KEYS,
  MODULE_META,
  moduleMetaByKey,
} from "../modules-client-meta";
import {
  LISTING_AUTHOR_LIMIT,
  LISTING_DESCRIPTION_LIMIT,
  LISTING_TITLE_LIMIT,
} from "../listing-limits";

test("tutors is not a listing module", () => {
  assert.equal(LISTING_MODULE_KEYS.has("tutors"), false);
  assert.equal(moduleMetaByKey("tutors"), undefined);
  assert.equal(MODULE_META.some((m) => m.key === "tutors"), false);
});

test("listing text limits", () => {
  assert.equal(LISTING_TITLE_LIMIT, 120);
  assert.equal(LISTING_AUTHOR_LIMIT, 80);
  assert.equal(LISTING_DESCRIPTION_LIMIT, 1000);
});
