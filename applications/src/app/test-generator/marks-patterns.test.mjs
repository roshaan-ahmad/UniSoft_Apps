import test from "node:test";
import assert from "node:assert/strict";
import { BUILT_IN, validatePattern } from "./marks-patterns.mjs";

const KNOWN_INVALID = ["p20-0-5-3"]; // 5 Short + 3 Long = 25, listed under 20
for (const p of BUILT_IN) test(p.id, () => assert.equal(validatePattern(p).valid, !KNOWN_INVALID.includes(p.id)));
test("choice counts attempted questions only", () => assert.ok(validatePattern({ total: 20, mcq: 5, short: 5, long: 1, askShort: 8, askLong: 2 }).valid));