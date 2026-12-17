import test from "node:test";
import assert from "node:assert/strict";
import { redactUrl, redactSecrets } from "@/lib/log-redact";

test("redactUrl masks a key query value", () => {
  const out = redactUrl("https://hatbadal.com/api/mcp?key=hb_mcp_secret123");
  assert.ok(out.includes("key=%5BREDACTED%5D") || out.includes("key=[REDACTED]"));
  assert.ok(!out.includes("hb_mcp_secret123"));
});

test("redactUrl leaves an ordinary URL unchanged", () => {
  const u = "https://hatbadal.com/listing/abc";
  assert.equal(redactUrl(u), u);
});

test("redactSecrets masks secret-looking fields deeply", () => {
  const out = redactSecrets({
    name: "Claude",
    key: "hb_mcp_x",
    nested: { authorization: "Bearer zzz", ok: 1 },
  }) as Record<string, unknown>;
  assert.equal(out.name, "Claude");
  assert.equal(out.key, "[REDACTED]");
  assert.deepEqual(out.nested, { authorization: "[REDACTED]", ok: 1 });
});

test("redactSecrets passes through primitives", () => {
  assert.equal(redactSecrets("hello"), "hello");
  assert.equal(redactSecrets(5), 5);
});
