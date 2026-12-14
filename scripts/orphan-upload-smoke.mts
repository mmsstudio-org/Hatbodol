// HatBodol — orphan upload tracking helpers smoke test.
// Pure functions only; this never calls storage or the database.
// Run: npx tsx scripts/orphan-upload-smoke.mts

import {
  clampOrphanUploadHours,
  collectUrlsFromContent,
  contentReferencesFile,
  isOrphanDue,
  orphanCutoff,
} from "@/lib/stored-file-shared";

let checks = 0;
function expect(actual: unknown, expected: unknown, label: string) {
  checks += 1;
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${label}: expected ${e}, got ${a}`);
}

// Setting clamp: default 24, 0 = off, max 720 (30 days).
expect(clampOrphanUploadHours(undefined), 24, "unset defaults to 24");
expect(clampOrphanUploadHours("bad"), 24, "malformed defaults to 24");
expect(clampOrphanUploadHours(0), 0, "0 turns cleanup off");
expect(clampOrphanUploadHours(-5), 0, "negative clamps to off");
expect(clampOrphanUploadHours(48), 48, "48 kept");
expect(clampOrphanUploadHours("72"), 72, "string hours parsed");
expect(clampOrphanUploadHours(99999), 720, "huge clamps to 720");

const now = new Date("2026-12-14T12:00:00Z");
expect(
  orphanCutoff(now, 24)?.toISOString(),
  "2026-12-13T12:00:00.000Z",
  "24h cutoff",
);
expect(orphanCutoff(now, 0), null, "off has no cutoff");
expect(
  isOrphanDue(new Date("2026-12-13T11:59:00Z"), now, 24),
  true,
  "older than 24h is due",
);
expect(
  isOrphanDue(new Date("2026-12-13T12:01:00Z"), now, 24),
  false,
  "younger than 24h is safe",
);
expect(
  isOrphanDue(new Date("2020-01-01T00:00:00Z"), now, 0),
  false,
  "off never deletes",
);

// Inline image URLs inside Tiptap JSON are collected for marking.
const doc = {
  type: "doc",
  content: [
    {
      type: "image",
      attrs: { src: "https://cdn.example.com/listings/uploads/u1/a.webp" },
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "see https://example.com/page, ok" },
        {
          type: "image",
          attrs: { src: "https://cdn.example.com/listings/uploads/u1/b.webp" },
        },
      ],
    },
  ],
};
expect(
  collectUrlsFromContent(doc).sort(),
  [
    "https://cdn.example.com/listings/uploads/u1/a.webp",
    "https://cdn.example.com/listings/uploads/u1/b.webp",
    "https://example.com/page",
  ],
  "urls collected from tiptap doc",
);
expect(collectUrlsFromContent(null), [], "null content has no urls");
expect(collectUrlsFromContent("plain text"), [], "plain text has no urls");

// Reference double-check matches by URL or key, anywhere nested.
const url = "https://cdn.example.com/listings/uploads/u1/a.webp";
const key = "listings/uploads/u1/a.webp";
expect(contentReferencesFile(doc, url, key), true, "content references url");
expect(
  contentReferencesFile({ logo: url }, url, key),
  true,
  "setting value references url",
);
expect(
  contentReferencesFile(`stored at ${key} today`, "", key),
  true,
  "text references key",
);
expect(
  contentReferencesFile(doc, "https://cdn.example.com/other.webp", "other.webp"),
  false,
  "unrelated file not referenced",
);
expect(contentReferencesFile(null, url, key), false, "null references nothing");
expect(contentReferencesFile(doc, "", ""), false, "empty url/key never match");

console.log(`orphan-upload smoke: ${checks} checks passed`);
