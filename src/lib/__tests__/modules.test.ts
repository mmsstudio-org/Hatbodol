import assert from "node:assert/strict";
import test from "node:test";
import {
  LISTING_MODULE_KEYS,
  MODULE_META,
  moduleMetaByKey,
} from "../modules-client-meta";
import {
  LISTING_AUTHOR_LIMIT,
  LISTING_BUNDLE_MAX_ITEMS,
  LISTING_DESCRIPTION_LIMIT,
  LISTING_EDITION_LIMIT,
  LISTING_PRICE_MAX_BDT,
  LISTING_SWAP_WANTED_LIMIT,
  LISTING_TITLE_LIMIT,
  LISTING_URL_LIMIT,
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
  assert.equal(LISTING_EDITION_LIMIT, 60);
  assert.equal(LISTING_SWAP_WANTED_LIMIT, 120);
  assert.equal(LISTING_BUNDLE_MAX_ITEMS, 20);
  assert.equal(LISTING_PRICE_MAX_BDT, 100000);
  assert.equal(LISTING_URL_LIMIT, 500);
});
