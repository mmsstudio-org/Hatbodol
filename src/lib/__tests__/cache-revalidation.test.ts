import test, { mock } from "node:test";
import assert from "node:assert/strict";

// Record what the mutation helpers ask Next.js to expire, instead of
// a real revalidateTag (which needs a running server). This is the
// SEC-21 regression guard: every public mutation must still expire
// the right cache tags immediately, or the feed would serve stale
// data for the long cache lifetime.
const calls: { tag: string; opts: unknown }[] = [];
let mode: "record" | "throw" = "record";
mock.module("next/cache", {
  namedExports: {
    revalidateTag: (tag: string, opts: unknown) => {
      if (mode === "throw") throw new Error("outside a request scope");
      calls.push({ tag, opts });
    },
  },
});

test("revalidateSettings expires settings + home copy", async () => {
  const { revalidateSettings } = await import("@/lib/revalidate-public");
  const { CACHE_TAGS } = await import("@/lib/cache-tags");
  calls.length = 0;
  revalidateSettings();
  const tags = calls.map((c) => c.tag);
  assert.deepEqual(tags.sort(), [CACHE_TAGS.settings, CACHE_TAGS.homeCopy].sort());
});

test("revalidateListings expires listings + home data", async () => {
  const { revalidateListings } = await import("@/lib/revalidate-public");
  const { CACHE_TAGS } = await import("@/lib/cache-tags");
  calls.length = 0;
  revalidateListings();
  const tags = calls.map((c) => c.tag);
  assert.deepEqual(tags.sort(), [CACHE_TAGS.listings, CACHE_TAGS.homeData].sort());
});

test("revalidateAllPublic expires every public tag", async () => {
  const { revalidateAllPublic } = await import("@/lib/revalidate-public");
  const { ALL_PUBLIC_CACHE_TAGS } = await import("@/lib/cache-tags");
  calls.length = 0;
  revalidateAllPublic();
  assert.deepEqual(
    calls.map((c) => c.tag).sort(),
    [...ALL_PUBLIC_CACHE_TAGS].sort(),
  );
});

test("every expiry uses the immediate { expire: 0 } form", async () => {
  const { revalidateSettings, revalidateListings, revalidateAllPublic } =
    await import("@/lib/revalidate-public");
  calls.length = 0;
  revalidateSettings();
  revalidateListings();
  revalidateAllPublic();
  assert.ok(calls.length > 0);
  for (const call of calls) {
    assert.deepEqual(call.opts, { expire: 0 });
  }
});

test("revalidatePublic swallows a throwing revalidateTag", async () => {
  mode = "throw";
  const { revalidatePublic } = await import("@/lib/revalidate-public");
  assert.doesNotThrow(() => revalidatePublic("any-tag"));
  mode = "record";
});
