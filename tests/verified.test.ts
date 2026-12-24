import test from "node:test";
import assert from "node:assert/strict";
import { parseVerified } from "../lib/verified";
import list from "../public/verified-tokens.json";

test("verified list is well formed", () => {
  assert.deepEqual(parseVerified(list).problems, []);
});

test("bad and duplicate entries are reported", () => {
  const t = { id: "a".repeat(64), symbol: "A", name: "A" };
  assert.equal(parseVerified({ tokens: [t, t, { id: "abc" }] }).problems.length, 2);
});
