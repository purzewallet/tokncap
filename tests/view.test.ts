import test from "node:test";
import assert from "node:assert/strict";
import { buildRows, filterRows, sortRows } from "../lib/view";
import { formatAmount, formatPercent, formatPrice } from "../lib/format";
import type { Token } from "../types";

// Synthetic values: test use only.
const token = (id: string, over: Partial<Token>): Token => ({
  id, name: id, symbol: id, decimals: 0, iconUrl: null, websiteUrl: null,
  priceBch: null, priceUsd: null, change24h: { bch: null, usd: null }, change7d: { bch: null, usd: null },
  sparkline7d: null, tvlBch: null, tvlUsd: null, firstPoolAt: null,
  totalSupply: null, circulatingSupply: null, marketCapUsd: null, ...over,
});
const tokens = [token("a", { tvlUsd: 5 }), token("b", {}), token("c", { tvlUsd: 50 })];
const rows = buildRows(tokens, { currency: "USD", timeframe: "3d", bchUsd: 200, volumeBch: { a: 2, b: null }, changes: { a: { bch: 1, usd: 2 } } });
const ids = (r: typeof rows) => r.map((x) => x.token.id).join("");
const none = { query: "", minTvlUsd: 0, featuredOnly: false, featured: [], hidden: [] };

test("currency and timeframe are resolved per row", () => {
  assert.equal(rows[0].volume, 400);
  assert.equal(rows[0].change, 2);
  assert.equal(rows[1].volume, null);
});

test("missing values sort last in both directions", () => {
  assert.equal(ids(sortRows(rows, "tvl", "desc")), "cab");
  assert.equal(ids(sortRows(rows, "tvl", "asc")), "acb");
});

test("search, minimum TVL, featured and hidden filters", () => {
  assert.equal(ids(filterRows(rows, { ...none, query: " C " })), "c");
  assert.equal(ids(filterRows(rows, { ...none, minTvlUsd: 10 })), "c");
  assert.equal(ids(filterRows(rows, { ...none, featuredOnly: true, featured: ["b"] })), "b");
  assert.equal(ids(filterRows(rows, { ...none, hidden: ["a"] })), "bc");
});

test("formatting", () => {
  assert.equal(formatPrice(0.000134896764, "USD"), "$0.0001349");
  assert.equal(formatPrice(null, "BCH"), "N/A");
  assert.equal(formatAmount(0, "USD"), "$0");
  assert.equal(formatAmount(335145, "USD"), "$335.15K");
  assert.equal(formatPercent(-1.59), "-1.59%");
});
