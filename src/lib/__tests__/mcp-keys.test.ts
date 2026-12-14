import test from "node:test";
import assert from "node:assert/strict";
import { mcpKeyExpiresAt, hashMcpKey, MCP_KEY_PREFIX } from "@/lib/mcp-keys";

test("mcpKeyExpiresAt: 0 and empty mean never", () => {
  assert.deepEqual(mcpKeyExpiresAt(0), { ok: true, at: null });
  assert.deepEqual(mcpKeyExpiresAt(null), { ok: true, at: null });
  assert.deepEqual(mcpKeyExpiresAt(undefined), { ok: true, at: null });
});

test("mcpKeyExpiresAt: a positive day count is in the future", () => {
  const out = mcpKeyExpiresAt(30);
  assert.equal(out.ok, true);
  assert.ok(out.at && out.at.getTime() > Date.now());
});

test("mcpKeyExpiresAt: negatives and fractions are rejected", () => {
  assert.equal(mcpKeyExpiresAt(-1).ok, false);
  assert.equal(mcpKeyExpiresAt(1.5).ok, false);
});

test("hashMcpKey is stable and hex", () => {
  const h = hashMcpKey(`${MCP_KEY_PREFIX}abc`);
  assert.equal(h, hashMcpKey(`${MCP_KEY_PREFIX}abc`));
  assert.match(h, /^[0-9a-f]{64}$/);
});
