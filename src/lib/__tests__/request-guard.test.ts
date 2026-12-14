import test from "node:test";
import assert from "node:assert/strict";
import {
  assertSameOrigin,
  assertJsonContentType,
  guardJsonMutation,
} from "@/lib/request-guard";

function req(headers: Record<string, string>): Request {
  return {
    headers: { get: (k: string) => headers[k.toLowerCase()] ?? null },
  } as unknown as Request;
}

test("assertSameOrigin allows a same-origin request", () => {
  const r = assertSameOrigin(
    req({ host: "hatbodol.com", origin: "https://hatbodol.com" }),
  );
  assert.equal(r, null);
});

test("assertSameOrigin rejects a cross-origin request with 403", () => {
  const r = assertSameOrigin(
    req({ host: "hatbodol.com", origin: "https://evil.com" }),
  );
  assert.equal(r?.status, 403);
});

test("assertSameOrigin rejects sec-fetch-site: cross-site", () => {
  const r = assertSameOrigin(
    req({ host: "hatbodol.com", "sec-fetch-site": "cross-site" }),
  );
  assert.equal(r?.status, 403);
});

test("assertSameOrigin allows a non-browser caller (no origin)", () => {
  assert.equal(assertSameOrigin(req({ host: "hatbodol.com" })), null);
});

test("assertJsonContentType rejects text/plain with 415", () => {
  const r = assertJsonContentType(req({ "content-type": "text/plain" }));
  assert.equal(r?.status, 415);
});

test("assertJsonContentType accepts application/json", () => {
  assert.equal(
    assertJsonContentType(req({ "content-type": "application/json" })),
    null,
  );
});

test("guardJsonMutation checks origin before content type", () => {
  const r = guardJsonMutation(
    req({ host: "hatbodol.com", origin: "https://evil.com", "content-type": "text/plain" }),
  );
  assert.equal(r?.status, 403);
});
