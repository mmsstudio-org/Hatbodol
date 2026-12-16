import test from "node:test";
import assert from "node:assert/strict";
import {
  donationMethodsJson,
  parseDonationMethods,
} from "@/lib/donation-methods-shared";

test("saved JSON trims trailing spaces from typed values", () => {
  const json = donationMethodsJson([
    { label: "বিকাশ / নগদ / রকেট ", number: "01725005722 ", name: "Send Money " },
  ]);
  assert.deepEqual(parseDonationMethods(json), [
    { label: "বিকাশ / নগদ / রকেট", number: "01725005722", name: "Send Money" },
  ]);
});

test("a new empty row does not reach the saved JSON", () => {
  const before = donationMethodsJson([
    { label: "বিকাশ / নগদ / রকেট", number: "01725005722", name: "Send Money" },
  ]);
  const afterAdd = donationMethodsJson([
    { label: "বিকাশ / নগদ / রকেট", number: "01725005722", name: "Send Money" },
    { label: "", number: "" },
  ]);
  // Identical JSON: clicking Add alone must not dirty the form.
  assert.equal(afterAdd, before);
});
