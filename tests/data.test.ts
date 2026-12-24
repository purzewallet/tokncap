// Fixtures are trimmed records captured from the live APIs on 2026-12-24. Test use only.
import test from "node:test";
import assert from "node:assert/strict";
import { candleRange, parseCandles, parseToken } from "../lib/api/cauldron";
import { fetchBchUsdAt, parseRate } from "../lib/api/price";
import { parseGuanaco } from "../lib/api/guanaco";
import { buildTokens } from "../lib/api/merge";
import { getJson, mapLimit, SourceError } from "../lib/api/http";
import { createCache } from "../lib/cache";
import { parseConfig } from "../lib/config";
import { changeStats } from "../lib/stats";
import config from "../public/config.json";

const ID = "5e4a058f6593be30090ce6e03282ab0a85ad393275f246c2fb34fae15da017da";
const GW = "https://ipfs.io/ipfs/";
const RES = {
  token_id: ID,
  bcmr: { name: "RES", token: { decimals: 6, symbol: "RES" }, uris: { icon: "https://bcmr.res.cash/.well-known/res.svg" } },
  price_now: 677595.6032334041,
  price_now_usd: 1.221908151311,
  change_24h_anchor_ts: 1797956158,
  change_24h_bp: -159,
  change_24h_usd_bp: 98,
  first_pool_ts: 1791474520,
  price_series_7d: [0.99512, 0.98556, 0.98891],
  tvl_sats: 92233426406,
};
const rate = { usd: 180.33, timestamp: 1798042625, stale: false };
const near = (a: number | null, b: number) => assert.ok(a !== null && Math.abs(a - b) / Math.abs(b) < 1e-6, `${a} != ${b}`);

test("token units, TVL and change", () => {
  const t = parseToken(RES, GW, rate.usd)!;
  near(t.priceBch! * rate.usd, t.priceUsd!);
  near(t.tvlBch, 1844.66852812);
  assert.equal(t.change24h.bch, -1.59);
  assert.equal(t.change7d.bch, null);
  assert.equal(t.marketCapUsd, null);
});

test("missing values stay null, never zero", () => {
  const t = parseToken({ token_id: ID, price_now: 5 }, GW, null)!;
  for (const v of [t.priceBch, t.priceUsd, t.tvlBch, t.tvlUsd, t.decimals, t.sparkline7d]) assert.equal(v, null);
});

test("young token has no change for a window older than its pool", () => {
  assert.equal(parseToken({ ...RES, first_pool_ts: 1798000000 }, GW, 1)!.change24h.bch, null);
});

test("ids are normalised, validated and de-duplicated; unsafe links dropped", () => {
  const { tokens, rejected } = buildTokens(
    [RES, { ...RES, token_id: ID.toUpperCase(), tvl_sats: 1 }, { token_id: "abc" }, null],
    GW,
    rate,
  );
  assert.equal(tokens.length, 1);
  assert.equal(rejected, 2);
  near(tokens[0].tvlBch, 1844.66852812);
  const bad = parseToken({ token_id: ID, bcmr: { uris: { icon: "javascript:alert(1)", web: "ipfs://abc/x.png" } } }, GW, 1)!;
  assert.equal(bad.iconUrl, null);
  assert.equal(bad.websiteUrl, "https://ipfs.io/ipfs/abc/x.png");
});

test("candles convert to BCH per whole token and skip bad rows", () => {
  const row = { time: 1797437975, open: 0.674, high: 0.68, low: 0.67, close: 0.6775956032334042, volume_sats: 397000000, transaction_count: 2 };
  const c = parseCandles({ candlesticks: [row, { time: 1, open: null }] }, 6);
  assert.equal(c.length, 1);
  near(c[0].close, 0.006775956032334);
  near(c[0].volumeBch, 3.97);
  assert.ok(candleRange("max", 1741000106, 1798042775)!.step >= 86400);
  assert.equal(candleRange("max", null, 1), null);
});

test("oracle is in cents and flags old prices", () => {
  const body = { oracle_price: 18033, oracle_timestamp: 1798042625 };
  assert.equal(parseRate(body, 1798042775).usd, 180.33);
  assert.equal(parseRate(body, 1798042625 + 7201).stale, true);
  assert.throws(() => parseRate(null, 0), SourceError);
});

test("historic rate rejects far answers and falls back to the v1 oracle", async () => {
  const at = 1_700_000_000;
  const fake = (async (url: string) =>
    Response.json({
      oracle_price: url.includes("token_id=") ? 25000 : 18000,
      oracle_timestamp: url.includes("token_id=") ? at - 60 : at + 30 * 86400,
    })) as unknown as typeof fetch;
  assert.equal((await fetchBchUsdAt(at, { fetchImpl: fake })).usd, 250);
  const far = (async () => Response.json({ oracle_price: 1, oracle_timestamp: 1 })) as unknown as typeof fetch;
  await assert.rejects(fetchBchUsdAt(at, { fetchImpl: far }), SourceError);
});

test("Guanaco totals per token", () => {
  const m = parseGuanaco([{ category: ID, satoshis: "100000000" }, { category: ID, satoshis: "50000000" }], {
    assets: [{ category: ID, volume24hSatoshis: "117193" }],
  }).get(ID)!;
  assert.equal(m.poolCount, 2);
  assert.equal(m.liquidityBch, 3);
  near(m.volume24hBch, 0.00117193);
  assert.equal(m.volume7dBch, null);
});

test("HTTP retries 500 but not 404", async () => {
  let calls = 0;
  const flaky = (async () => new Response("{}", { status: ++calls < 3 ? 500 : 200 })) as typeof fetch;
  await getJson("x", "https://e.test", { fetchImpl: flaky, backoffMs: 1 });
  assert.equal(calls, 3);
  calls = 0;
  const missing = (async () => (calls++, new Response("", { status: 404 }))) as typeof fetch;
  await assert.rejects(getJson("x", "https://e.test", { fetchImpl: missing, backoffMs: 1 }), SourceError);
  assert.equal(calls, 1);
});

test("cache serves stale data on failure and shares in-flight loads", async () => {
  let now = 0;
  let loads = 0;
  const get = createCache<number>(10, () => now);
  const [a, b] = await Promise.all([get("k", async () => ++loads), get("k", async () => ++loads)]);
  assert.deepEqual([a.value, b.value, loads], [1, 1, 1]);
  now = 20;
  const stale = await get("k", async () => Promise.reject(new Error("down")));
  assert.deepEqual([stale.value, stale.stale, stale.error], [1, true, "down"]);
  await assert.rejects(get("new", async () => Promise.reject(new Error("down"))));
});

test("failed items are null", async () => {
  const r = await mapLimit([1, 2, 3], 2, async (n) => (n === 2 ? Promise.reject(new Error()) : n));
  assert.deepEqual(r, { results: [1, null, 3], failed: 1 });
});

test("change stats compare like units", async () => {
  const token = parseToken(RES, GW, rate.usd)!;
  const fake = (async (url: string) =>
    Response.json(
      url.includes("/oracle/") ? { oracle_price: 18033, oracle_timestamp: 1797783975 } : { price: 0.6775956032334042 / 2 },
    )) as unknown as typeof fetch;
  const s = await changeStats([token], "3d", rate.usd, { fetchImpl: fake }, 1798042775);
  near(s.values[ID]!.bch, 100);
  near(s.values[ID]!.usd, 100);
});

test("config is valid and bad values fall back", () => {
  assert.deepEqual(parseConfig(config).problems, []);
  const r = parseConfig({ refreshIntervalSeconds: 1, hiddenTokens: ["nope"] });
  assert.equal(r.config.refreshIntervalSeconds, 30);
  assert.equal(r.problems.length, 2);
});
