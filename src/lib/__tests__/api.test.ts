import test from "node:test";
import assert from "node:assert/strict";
import { ApiError, apiGet, isUnauthorized } from "@/lib/api";

function stubFetch(status: number, body: unknown) {
  const original = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    })) as typeof fetch;
  return () => {
    globalThis.fetch = original;
  };
}

test("apiGet throws ApiError with the HTTP status on 401", async () => {
  const restore = stubFetch(401, { error: "Unauthorized" });
  try {
    await assert.rejects(apiGet("/api/proposals"), (e: unknown) => {
      assert.ok(e instanceof ApiError);
      assert.equal(e.status, 401);
      assert.equal(e.message, "Unauthorized");
      assert.ok(isUnauthorized(e));
      return true;
    });
  } finally {
    restore();
  }
});

test("a 500 is a real error, not a guest state", async () => {
  const restore = stubFetch(500, { error: "boom" });
  try {
    await assert.rejects(apiGet("/api/proposals"), (e: unknown) => {
      assert.ok(e instanceof ApiError);
      assert.equal(e.status, 500);
      assert.equal(isUnauthorized(e), false);
      return true;
    });
  } finally {
    restore();
  }
});

test("isUnauthorized is false for plain errors", () => {
  assert.equal(isUnauthorized(new Error("Unauthorized")), false);
  assert.equal(isUnauthorized(null), false);
});
