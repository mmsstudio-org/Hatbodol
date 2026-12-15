import test from "node:test";
import assert from "node:assert/strict";
import {
  SALARY_MAX_BDT,
  SALARY_OVER_FILTER_BDT,
  SALARY_PRESETS_BDT,
  canApproveTutorVerification,
  isAcceptedTutorPhotoUrl,
  parseAdminTutorTab,
  parseTutorPackages,
  planDefaultPackageCleanup,
  tutorMatchScore,
} from "@/lib/tutors-shared";

test("tutor packages parse, dedupe and sort", () => {
  assert.deepEqual(
    parseTutorPackages('[{"days":60,"price":200},{"days":30,"price":0},{"days":30,"price":9}]'),
    [
      { days: 30, price: 0 },
      { days: 60, price: 200 },
    ],
  );
  assert.equal(parseTutorPackages("junk")[0].days, 30);
});

test("match score rewards subject, class and area", () => {
  const tutor = {
    subjects: ["math", "physics"],
    classes: ["hsc"],
    areaIds: ["a1"],
    online: false,
  };
  assert.equal(
    tutorMatchScore(tutor, {
      subjects: ["math"],
      classLevel: "hsc",
      areaId: "a1",
      online: false,
    }),
    100,
  );
  assert.ok(
    tutorMatchScore(tutor, {
      subjects: ["english"],
      classLevel: "class_1_5",
      areaId: "a2",
      online: false,
    }) < 30,
  );
  assert.equal(
    tutorMatchScore(
      { ...tutor, online: true },
      { subjects: ["math", "english"], classLevel: "hsc", areaId: null, online: true },
    ),
    75,
  );
});

test("duplicate default packages keep the grant-referenced row", () => {
  const rows = [
    { id: "a30", key: null, days: 30, nameBn: "১ মাস", nameEn: "1 month", createdAt: "2026-12-01", grantCount: 0 },
    { id: "b30", key: null, days: 30, nameBn: "১ মাস", nameEn: "1 month", createdAt: "2026-12-02", grantCount: 3 },
    { id: "a60", key: null, days: 60, nameBn: "২ মাস", nameEn: "2 months", createdAt: "2026-12-01", grantCount: 0 },
    { id: "b60", key: null, days: 60, nameBn: "২ মাস", nameEn: "2 months", createdAt: "2026-12-02", grantCount: 0 },
    { id: "custom30", key: null, days: 30, nameBn: "অফার", nameEn: "Offer", createdAt: "2026-12-01", grantCount: 9 },
  ];
  const plan = planDefaultPackageCleanup(rows);
  assert.deepEqual(plan, [
    { key: "default-30", keeperId: "b30", duplicateIds: ["a30"] },
    { key: "default-60", keeperId: "a60", duplicateIds: ["b60"] },
  ]);
});

test("keyed default wins over unkeyed duplicate", () => {
  const plan = planDefaultPackageCleanup([
    { id: "old", key: null, days: 90, nameBn: "৩ মাস", nameEn: "3 months", createdAt: "2026-12-01", grantCount: 5 },
    { id: "keyed", key: "default-90", days: 90, nameBn: "৩ মাস", nameEn: "3 months", createdAt: "2026-12-03", grantCount: 0 },
  ]);
  assert.deepEqual(plan, [
    { key: "default-90", keeperId: "keyed", duplicateIds: ["old"] },
  ]);
});

test("salary presets reach 30000 and validation cap is 100000", () => {
  assert.equal(Math.max(...SALARY_PRESETS_BDT), 30000);
  assert.ok(SALARY_PRESETS_BDT.includes(20000));
  assert.equal(SALARY_OVER_FILTER_BDT, 20000);
  assert.equal(SALARY_MAX_BDT, 100000);
});

test("admin tutor tab param accepts valid values only", () => {
  for (const tab of ["pending", "all", "guardian", "reports", "packages"])
    assert.equal(parseAdminTutorTab(tab), tab);
  assert.equal(parseAdminTutorTab(null), "pending");
  assert.equal(parseAdminTutorTab(undefined), "pending");
  assert.equal(parseAdminTutorTab(""), "pending");
  assert.equal(parseAdminTutorTab("junk"), "pending");
  assert.equal(parseAdminTutorTab("ALL"), "pending");
});

test("verification approve only in pending tab with a document", () => {
  assert.equal(
    canApproveTutorVerification({ tab: "pending", verified: false, hasDocument: true }),
    true,
  );
  assert.equal(
    canApproveTutorVerification({ tab: "pending", verified: false, hasDocument: false }),
    false,
  );
  assert.equal(
    canApproveTutorVerification({ tab: "all", verified: false, hasDocument: true }),
    false,
  );
  assert.equal(
    canApproveTutorVerification({ tab: "all", verified: false, hasDocument: false }),
    false,
  );
  assert.equal(
    canApproveTutorVerification({ tab: "pending", verified: true, hasDocument: true }),
    false,
  );
});

test("tutor photo URL without upload: only saved or exact Google image", () => {
  const google = "https://lh3.googleusercontent.com/a/example=s96-c";
  const saved = "https://storage.example.com/tutor-photo.webp";
  assert.equal(isAcceptedTutorPhotoUrl(google, null, google), true);
  assert.equal(isAcceptedTutorPhotoUrl(saved, saved, google), true);
  // Older saved Drive photo still passes unchanged.
  const oldDrive = "https://drive.google.com/thumbnail?id=old&sz=w1600";
  assert.equal(isAcceptedTutorPhotoUrl(oldDrive, oldDrive, google), true);
  // New Drive or other external links are rejected.
  assert.equal(
    isAcceptedTutorPhotoUrl("https://drive.google.com/file/d/new/view", null, google),
    false,
  );
  assert.equal(
    isAcceptedTutorPhotoUrl("https://example.com/photo.jpg", saved, google),
    false,
  );
  // A different Google-hosted image is not the account image.
  assert.equal(
    isAcceptedTutorPhotoUrl("https://lh3.googleusercontent.com/a/other=s96-c", null, google),
    false,
  );
  assert.equal(isAcceptedTutorPhotoUrl(null, saved, google), false);
  assert.equal(isAcceptedTutorPhotoUrl(google, null, null), false);
});
