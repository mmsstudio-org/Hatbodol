import test from "node:test";
import assert from "node:assert/strict";
import {
  noticeExpiresAt,
  noticeExpiryDaysLeft,
  noticeIsExpired,
  validateNotice,
} from "@/lib/system-notices-shared";
import { clampNotificationReadDays } from "@/lib/cleanup-shared";

const valid = {
  titleBn: "শিরোনাম",
  titleEn: "Title",
  bodyBn: "বার্তা",
  bodyEn: "Message",
  link: "/listings",
  audience: "TUTORS",
  pinned: true,
  expiryDays: 7,
  sendPush: true,
};

test("notice validation accepts a full BN/EN payload", () => {
  const result = validateNotice(valid);
  assert.ok("value" in result);
  if ("value" in result) {
    assert.equal(result.value.audience, "TUTORS");
    assert.equal(result.value.expiryDays, 7);
    assert.equal(result.value.sendPush, true);
  }
});

test("notice validation requires both languages and a safe link", () => {
  assert.ok("error" in validateNotice({ ...valid, titleEn: "" }));
  assert.ok("error" in validateNotice({ ...valid, bodyBn: " " }));
  assert.ok(
    "error" in validateNotice({ ...valid, link: "javascript:alert(1)" }),
  );
  assert.ok("error" in validateNotice({ ...valid, link: "//evil.example" }));
  assert.ok("error" in validateNotice({ ...valid, audience: "EVERYONE" }));
  assert.ok("error" in validateNotice({ ...valid, expiryDays: 400 }));
  const noExpiry = validateNotice({ ...valid, expiryDays: 0, link: "" });
  assert.ok("value" in noExpiry);
  if ("value" in noExpiry) {
    assert.equal(noExpiry.value.expiryDays, null);
    assert.equal(noExpiry.value.link, null);
  }
});

test("notice expiry helpers", () => {
  const now = new Date("2026-12-14T00:00:00Z");
  assert.equal(noticeExpiresAt(null, now), null);
  assert.equal(
    noticeExpiresAt(7, now)?.toISOString(),
    "2026-12-21T00:00:00.000Z",
  );
  assert.equal(noticeIsExpired(null, now), false);
  assert.equal(noticeIsExpired("2026-12-13T00:00:00Z", now), true);
  assert.equal(noticeExpiryDaysLeft(null, now), null);
  assert.equal(noticeExpiryDaysLeft("2026-12-13T00:00:00Z", now), 0);
  assert.equal(noticeExpiryDaysLeft("2026-12-20T12:00:00Z", now), 7);
});

test("read notification retention clamp", () => {
  assert.equal(clampNotificationReadDays(0), 0);
  assert.equal(clampNotificationReadDays(90), 90);
  assert.equal(clampNotificationReadDays(1), 7);
  assert.equal(clampNotificationReadDays(9999), 365);
  assert.equal(clampNotificationReadDays("junk"), 90);
  assert.equal(clampNotificationReadDays(undefined), 90);
});
