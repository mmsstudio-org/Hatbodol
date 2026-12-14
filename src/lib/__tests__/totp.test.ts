import test from "node:test";
import assert from "node:assert/strict";
import { normalizeBackupCode, isAdminRole, BACKUP_CODE_COUNT } from "@/lib/totp";

test("normalizeBackupCode uppercases and strips separators", () => {
  assert.equal(normalizeBackupCode("ab12-cd34"), "AB12CD34");
  assert.equal(normalizeBackupCode(" AB12 CD34 "), "AB12CD34");
});

test("isAdminRole is true only for ADMIN / SUPER_ADMIN", () => {
  assert.equal(isAdminRole("ADMIN"), true);
  assert.equal(isAdminRole("SUPER_ADMIN"), true);
  assert.equal(isAdminRole("USER"), false);
  assert.equal(isAdminRole(null), false);
});

test("there are 10 backup codes", () => {
  assert.equal(BACKUP_CODE_COUNT, 10);
});
