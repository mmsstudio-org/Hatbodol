import test from "node:test";
import assert from "node:assert/strict";
import {
  SECTIONS,
  SECTION_GROUPS,
  SECTION_ORDER,
  settingsAnchorHref,
} from "@/app/admin/settings/_components/settings-sections";
import {
  EXTRA_SEARCH_ENTRIES,
  SETTINGS_SEARCH_ENTRIES,
} from "@/components/admin/admin-search-index";
import {
  settingsLandingPage,
  visibleSettingsPages,
} from "@/lib/settings-pages";

test("every settings section lives on exactly one page and group", () => {
  const ids = SECTIONS.map((section) => section.id);
  assert.equal(new Set(ids).size, ids.length, "duplicate section id");
  assert.deepEqual(
    [...SECTION_ORDER].sort(),
    [...ids].sort(),
    "groups must cover every section exactly once",
  );
  for (const group of SECTION_GROUPS) {
    for (const id of group.sectionIds) {
      const section = SECTIONS.find((s) => s.id === id);
      assert.equal(section?.page, group.page, `${id} group page mismatch`);
    }
  }
});

test("no setting key is lost; only payment methods appear twice", () => {
  const keys = SECTIONS.flatMap((section) => section.keys);
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  const duplicated = [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([key]) => key);
  // donation_payment_methods is TECHNICAL storage shown in the
  // Site Info Donations card, plus a Technical card that renders
  // only for a technical-only grant. Every other key is unique.
  assert.deepEqual(duplicated, ["donation_payment_methods"]);
  assert.equal(new Set(keys).size, 332);
});

test("texts holds homepage copy only, site-info holds no copy", () => {
  for (const section of SECTIONS) {
    if (section.page === "texts") {
      assert.ok(section.id.startsWith("copy-"), section.id);
    }
    if (section.id.startsWith("copy-")) {
      assert.equal(section.page, "texts", section.id);
    }
  }
});

test("page visibility follows the basic/technical permissions", () => {
  assert.deepEqual(
    visibleSettingsPages({ basic: true, technical: false }).map((p) => p.id),
    ["site-info", "texts"],
  );
  assert.deepEqual(
    visibleSettingsPages({ basic: false, technical: true }).map((p) => p.id),
    ["technical"],
  );
  assert.equal(
    settingsLandingPage({ basic: false, technical: true })?.id,
    "technical",
  );
  assert.equal(settingsLandingPage({ basic: false, technical: false }), null);
});

test("old anchors map to the page holding the card now", () => {
  const both = { basic: true, technical: true };
  assert.equal(
    settingsAnchorHref("identity", both),
    "/admin/settings/site-info#settings-identity",
  );
  assert.equal(
    settingsAnchorHref("copy-hero", both),
    "/admin/settings/texts#settings-copy-hero",
  );
  assert.equal(
    settingsAnchorHref("telegram", both),
    "/admin/settings/technical#settings-telegram",
  );
  assert.equal(
    settingsAnchorHref("remote-config", both),
    "/admin/settings/technical#settings-remote-config",
  );
  assert.equal(settingsAnchorHref("nope", both), "/admin/settings/site-info");
  // Technical-only callers following the old mixed cards land on
  // the Technical card holding their TECHNICAL fields.
  const technicalOnly = { basic: false, technical: true };
  assert.equal(
    settingsAnchorHref("proposals", technicalOnly),
    "/admin/settings/technical#settings-sold-rules",
  );
  assert.equal(
    settingsAnchorHref("donations", technicalOnly),
    "/admin/settings/technical#settings-donation-methods",
  );
});

test("admin search entries match the section registry", () => {
  const byId = new Map(SECTIONS.map((section) => [section.id, section]));
  for (const entry of SETTINGS_SEARCH_ENTRIES) {
    if (entry.id === "remote-config") {
      assert.equal(entry.page, "technical");
      continue;
    }
    const section = byId.get(entry.id);
    assert.ok(section, `search entry ${entry.id} has no section`);
    assert.equal(entry.page, section.page, `${entry.id} page mismatch`);
  }
  // Every section is findable from the global search.
  const searchable = new Set(SETTINGS_SEARCH_ENTRIES.map((e) => e.id));
  for (const section of SECTIONS) {
    assert.ok(searchable.has(section.id), `${section.id} not in search`);
  }
});

test("fee packages are searched in Tutors admin, not in settings", () => {
  const packages = EXTRA_SEARCH_ENTRIES.find(
    (e) => e.id === "tutor-fee-packages",
  );
  assert.equal(packages?.href, "/admin/tutors?tab=packages");
  assert.equal(packages?.permission, "admin.tutors");
  // No settings search entry advertises fee packages any more,
  // and the tutor review rule key stays in Technical settings.
  for (const entry of SETTINGS_SEARCH_ENTRIES) {
    assert.ok(!entry.keywords.includes("fee package"), entry.id);
  }
  const tutors = SECTIONS.find((section) => section.id === "tutors");
  assert.deepEqual(tutors?.keys, [
    "tutor_sensitive_change_requires_review",
  ]);
});
