// HatBodol — Firebase push helpers smoke test.
// Pure functions only; this never calls Firebase or the database.
// Run: npx tsx scripts/push-smoke.mts

import {
  buildPushData,
  isFirebaseClientConfigured,
  isFirebaseServerConfigured,
  isInvalidTokenError,
  normalizePrivateKey,
  notificationUrl,
  validateBroadcast,
  validatePushToken,
} from "@/lib/push-shared";

let checks = 0;
function expect(actual: unknown, expected: unknown, label: string) {
  checks += 1;
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${label}: expected ${e}, got ${a}`);
}

expect(isFirebaseServerConfigured({}), false, "server unconfigured");
expect(
  isFirebaseServerConfigured({
    FIREBASE_PROJECT_ID: "p",
    FIREBASE_CLIENT_EMAIL: "a@b",
    FIREBASE_PRIVATE_KEY: "k",
  }),
  true,
  "server configured",
);
expect(isFirebaseClientConfigured({}), false, "client unconfigured");
expect(
  isFirebaseClientConfigured({
    NEXT_PUBLIC_FIREBASE_API_KEY: "k",
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: "p",
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "1",
    NEXT_PUBLIC_FIREBASE_APP_ID: "app",
    NEXT_PUBLIC_FIREBASE_VAPID_KEY: "v",
  }),
  true,
  "client configured",
);
expect(
  normalizePrivateKey("-----BEGIN-----\\nabc\\n-----END-----\\n"),
  "-----BEGIN-----\nabc\n-----END-----\n",
  "private key newlines",
);
expect(validatePushToken("  tok  "), "tok", "token trimmed");
expect(validatePushToken(""), null, "empty token");
expect(validatePushToken(42), null, "non-text token");
expect(
  isInvalidTokenError("messaging/registration-token-not-registered"),
  true,
  "prune not registered",
);
expect(
  isInvalidTokenError("messaging/invalid-registration-token"),
  true,
  "prune invalid token",
);
expect(
  isInvalidTokenError("messaging/quota-exceeded"),
  false,
  "quota keeps token",
);
expect(notificationUrl("NEW_PROPOSAL"), "/proposals", "proposal link");
expect(
  notificationUrl("LISTING_APPROVED", "hsc-physics-x"),
  "/listing/hsc-physics-x",
  "approved listing link",
);
expect(notificationUrl("LISTING_REJECTED"), "/my-listings", "rejected link");
expect(notificationUrl("REPORT_UPDATE"), "/notifications", "report link");
expect(
  buildPushData({ url: "/proposals", type: "NEW_PROPOSAL", notificationId: "n1" }),
  { url: "/proposals", type: "NEW_PROPOSAL", notificationId: "n1" },
  "push data strings",
);

// Broadcast validation.
expect(
  validateBroadcast({ title: " Hi ", body: " Body ", link: "/listings" }),
  { value: { title: "Hi", body: "Body", link: "/listings" } },
  "broadcast site link",
);
expect(
  "value" in validateBroadcast({ title: "Hi", body: "Body", link: "https://example.com/x" }),
  true,
  "broadcast https link",
);
expect(
  "error" in validateBroadcast({ title: "", body: "Body" }),
  true,
  "broadcast title required",
);
expect(
  "error" in validateBroadcast({ title: "Hi", body: "x".repeat(301) }),
  true,
  "broadcast body cap",
);
expect(
  "error" in validateBroadcast({ title: "Hi", body: "Body", link: "javascript:alert(1)" }),
  true,
  "broadcast javascript link rejected",
);
expect(
  "error" in validateBroadcast({ title: "Hi", body: "Body", link: "//evil.example" }),
  true,
  "broadcast protocol-relative link rejected",
);
expect(
  validateBroadcast({ title: "Hi", body: "Body" }),
  { value: { title: "Hi", body: "Body", link: null } },
  "broadcast link optional",
);

// Cleanup retention rules.
const { clampRetentionDays, isStaleToken, soldImageDue } = await import(
  "@/lib/cleanup-shared"
);
expect(clampRetentionDays(undefined, 90, 7, 365), 90, "retention default");
expect(clampRetentionDays(3, 90, 7, 365), 7, "retention min clamp");
expect(clampRetentionDays(999, 30, 1, 365), 365, "retention max clamp");
expect(clampRetentionDays("45", 90, 7, 365), 45, "retention string value");
const now = new Date("2026-12-13T00:00:00.000Z");
expect(
  isStaleToken(new Date("2026-09-01T00:00:00.000Z"), now, 90),
  true,
  "token stale after 90 days",
);
expect(
  isStaleToken(new Date("2026-12-01T00:00:00.000Z"), now, 90),
  false,
  "recent token kept",
);
expect(
  soldImageDue(
    { status: "SOLD", soldAt: new Date("2026-11-01T00:00:00.000Z"), assumedSoldAt: null, updatedAt: now },
    now,
    30,
  ),
  true,
  "sold images due after 30 days",
);
expect(
  soldImageDue(
    { status: "SOLD", soldAt: new Date("2026-12-01T00:00:00.000Z"), assumedSoldAt: null, updatedAt: now },
    now,
    30,
  ),
  false,
  "recent sale images kept",
);
expect(
  soldImageDue(
    { status: "ASSUMED_SOLD", soldAt: null, assumedSoldAt: new Date("2026-11-01T00:00:00.000Z"), updatedAt: now },
    now,
    30,
  ),
  true,
  "assumed sold uses assumedSoldAt",
);
expect(
  soldImageDue(
    { status: "ACTIVE", soldAt: new Date("2026-01-01T00:00:00.000Z"), assumedSoldAt: null, updatedAt: now },
    now,
    30,
  ),
  false,
  "active listing never cleaned",
);

console.log(`push smoke: ${checks} checks passed`);
