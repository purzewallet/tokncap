import test from "node:test";
import assert from "node:assert/strict";
import { isCashAddress } from "../lib/cashaddr";
import { parseConfig } from "../lib/config";
import config from "../public/config.json";

test("donation addresses have valid checksums and survive config parsing", () => {
  const { bchAddress, tokenAddress } = config.donation;
  assert.ok(isCashAddress(bchAddress));
  assert.ok(isCashAddress(tokenAddress));
  assert.ok(!isCashAddress(bchAddress.slice(0, -1) + "q"));
  assert.deepEqual(parseConfig(config).problems, []);
});
