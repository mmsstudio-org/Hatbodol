import test from "node:test";
import assert from "node:assert/strict";
import {
  parseTutorPackages,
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
