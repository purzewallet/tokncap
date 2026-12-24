import test from "node:test";
import assert from "node:assert/strict";
import { ema, rsi, sma } from "../lib/indicators";
import { parseTransactions } from "../lib/api/transactions";

test("moving averages and RSI", () => {
  assert.deepEqual(sma([1, 2, 3, 4], 2), [null, 1.5, 2.5, 3.5]);
  assert.deepEqual(ema([1, 2, 3, 4], 3), [null, null, 2, 3]);
  assert.deepEqual(rsi([1, 2, 3, 4], 2), [null, null, 100, 100]);
  assert.deepEqual(rsi([2, 3, 2], 2), [null, null, 50]);
});

test("transactions: bad rows dropped, pending marked", () => {
  const rows = parseTransactions([{ txid: "a".repeat(64), blockhash: null, timestamp_guess: 5, kind: "trade" }, { txid: "x" }]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].confirmed, false);
});
