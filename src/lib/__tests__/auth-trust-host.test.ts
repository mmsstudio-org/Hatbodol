import test from "node:test";
import assert from "node:assert/strict";
import { resolveTrustHost } from "@/lib/auth-trust-host";

test("production localhost with only NEXTAUTH_URL is trusted (the bug)", () => {
  assert.equal(
    resolveTrustHost({
      NODE_ENV: "production",
      NEXTAUTH_URL: "http://localhost:3000",
    }),
    true,
  );
});

test("production with AUTH_URL pinned is trusted", () => {
  assert.equal(
    resolveTrustHost({ NODE_ENV: "production", AUTH_URL: "https://hatbodol.app" }),
    true,
  );
});

test("production self-host with nothing set is not trusted", () => {
  assert.equal(resolveTrustHost({ NODE_ENV: "production" }), false);
  assert.equal(
    resolveTrustHost({ NODE_ENV: "production", NEXTAUTH_URL: "  " }),
    false,
  );
});

test("AUTH_TRUST_HOST=true opts in explicitly", () => {
  assert.equal(
    resolveTrustHost({ NODE_ENV: "production", AUTH_TRUST_HOST: "true" }),
    true,
  );
  assert.equal(
    resolveTrustHost({ NODE_ENV: "production", AUTH_TRUST_HOST: "1" }),
    true,
  );
});

test("AUTH_TRUST_HOST=false really means false", () => {
  // @auth/core reads this env by truthiness, so "false" would
  // trust every host there. The explicit parse must win even
  // over a pinned URL and Vercel.
  assert.equal(
    resolveTrustHost({ NODE_ENV: "production", AUTH_TRUST_HOST: "false" }),
    false,
  );
  assert.equal(
    resolveTrustHost({
      NODE_ENV: "production",
      AUTH_TRUST_HOST: "false",
      NEXTAUTH_URL: "https://hatbodol.app",
      VERCEL: "1",
    }),
    false,
  );
});

test("Vercel and dev are trusted without extra env", () => {
  assert.equal(resolveTrustHost({ NODE_ENV: "production", VERCEL: "1" }), true);
  assert.equal(resolveTrustHost({ NODE_ENV: "development" }), true);
  assert.equal(resolveTrustHost({}), true);
});
