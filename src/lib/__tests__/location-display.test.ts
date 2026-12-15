import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatLocation,
  locationParts,
  type AreaChainNode,
} from "@/lib/location-display";

const chain: AreaChainNode = {
  nameBn: "কাচিঝুলি",
  nameEn: "Kachijhuli",
  level: "AREA",
  parent: {
    nameBn: "ময়মনসিংহ সদর",
    nameEn: "Mymensingh Sadar",
    level: "UPAZILA",
    parent: {
      nameBn: "ময়মনসিংহ",
      nameEn: "Mymensingh",
      level: "DISTRICT",
      parent: null,
    },
  },
};

test("cards show area and upazila", () => {
  assert.equal(
    formatLocation(locationParts(chain), "bn"),
    "কাচিঝুলি, ময়মনসিংহ সদর",
  );
  assert.equal(
    formatLocation(locationParts(chain), "en"),
    "Kachijhuli, Mymensingh Sadar",
  );
});

test("detail pages add the district", () => {
  assert.equal(
    formatLocation(locationParts(chain), "bn", true),
    "কাচিঝুলি, ময়মনসিংহ সদর, ময়মনসিংহ",
  );
});

test("duplicate upazila and district names show once", () => {
  const same: AreaChainNode = {
    nameBn: "টাউন হল",
    nameEn: "Town Hall",
    level: "AREA",
    parent: {
      nameBn: "ময়মনসিংহ",
      nameEn: "Mymensingh",
      level: "UPAZILA",
      parent: {
        nameBn: "ময়মনসিংহ",
        nameEn: "Mymensingh",
        level: "DISTRICT",
        parent: null,
      },
    },
  };
  assert.equal(
    formatLocation(locationParts(same), "bn", true),
    "টাউন হল, ময়মনসিংহ",
  );
});

test("missing chain formats empty", () => {
  assert.equal(formatLocation(null, "bn"), "");
  assert.equal(locationParts(null), null);
});
