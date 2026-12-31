import test from "node:test";
import assert from "node:assert/strict";
import { canSignIn, schoolFilter, planActive, csvCell } from "../src/suite/rules.mjs";

const admin = { _id: "A", role: "admin", active: true };
const teacher = { _id: "T", role: "teacher", adminId: "A", active: true };
test("blacklisted admin blocks the school's teacher", () => {
  assert.equal(canSignIn(teacher, admin), true);
  assert.equal(canSignIn(teacher, { ...admin, blacklisted: { at: new Date() } }), false);
});
test("queries stay inside one school", () => {
  assert.deepEqual(schoolFilter(teacher), { adminId: "A" });
  assert.deepEqual(schoolFilter(admin), { adminId: "A" });
  assert.throws(() => schoolFilter({ role: "teacher" }));
});
test("expired plan and unsafe CSV cells", () => {
  assert.equal(planActive({ planEnd: new Date(0) }), false);
  assert.equal(csvCell("=1+1"), "\"'=1+1\"");
});
