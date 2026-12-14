import test from "node:test";
import assert from "node:assert/strict";
import {
  finalNext,
  loginHref,
  onboardingHref,
  safeNext,
} from "@/lib/safe-next";

test("safeNext accepts same-site paths", () => {
  assert.equal(safeNext("/proposals", "/"), "/proposals");
  assert.equal(safeNext("/profile/tutor?tab=1", "/"), "/profile/tutor?tab=1");
  assert.equal(safeNext("/onboarding?next=%2Fpost", "/"), "/onboarding?next=%2Fpost");
});

test("safeNext rejects open-redirect shapes", () => {
  assert.equal(safeNext("https://evil.example", "/"), "/");
  assert.equal(safeNext("//evil.example", "/"), "/");
  assert.equal(safeNext("/\\evil.example", "/"), "/");
  assert.equal(safeNext("proposals", "/"), "/");
  assert.equal(safeNext(null, "/"), "/");
  assert.equal(safeNext("", "/"), "/");
});

test("finalNext rejects auth screens so login cannot loop", () => {
  assert.equal(finalNext("/proposals"), "/proposals");
  assert.equal(finalNext("/login"), null);
  assert.equal(finalNext("/onboarding"), null);
  assert.equal(finalNext("/onboarding?next=%2Fpost"), null);
  assert.equal(finalNext("/totp-challenge"), null);
  assert.equal(finalNext("//evil.example"), null);
  assert.equal(finalNext(null), null);
});

test("loginHref and onboardingHref carry the destination", () => {
  assert.equal(loginHref("/proposals"), "/login?next=%2Fproposals");
  assert.equal(loginHref("/profile/tutor"), "/login?next=%2Fprofile%2Ftutor");
  assert.equal(onboardingHref("/proposals"), "/onboarding?next=%2Fproposals");
  assert.equal(onboardingHref(null), "/onboarding");
  assert.equal(onboardingHref("//evil.example"), "/onboarding");
});
