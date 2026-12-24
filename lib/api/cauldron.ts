import type { Candle, Change, Timeframe, Token } from "../../types";
import { categoryId, decimals, isObject, nonNegative, num, positive, safeUrl, text } from "../validate";
import { getJson, SourceError, type HttpOptions } from "./http";

export const INDEXER = "https://indexer.riften.net";
const SATS = 1e8;
const PAGE = 1000;

const pct = (bp: unknown) => {
  const n = num(bp);
  return n === null ? null : n / 100;
};

function change(r: Record<string, unknown>, span: "24h" | "7d", firstPool: number | null): Change {
  const anchor = num(r[`change_${span}_anchor_ts`]);
  // A token younger than the window has no real change for it.
  if (anchor !== null && firstPool !== null && firstPool > anchor) return { bch: null, usd: null };
  return { bch: pct(r[`change_${span}_bp`]), usd: pct(r[`change_${span}_usd_bp`]) };
}

export function parseToken(raw: unknown, ipfsGateway: string, bchUsd: number | null): Token | null {
  if (!isObject(raw)) return null;
  const id = categoryId(raw.token_id);
  if (!id) return null;

  const bcmr = isObject(raw.bcmr) ? raw.bcmr : {};
  const meta = isObject(bcmr.token) ? bcmr.token : {};
  const uris = isObject(bcmr.uris) ? bcmr.uris : {};
  const dec = decimals(meta.decimals);

  // Without verified decimals a "per whole token" price cannot be trusted.
  const priceSats = dec === null ? null : positive(raw.price_now);
  const tvlSats = nonNegative(raw.tvl_sats);
  const tvlBch = tvlSats === null ? null : (tvlSats * 2) / SATS; // tvl_sats is the BCH side only
  const firstPool = positive(raw.first_pool_ts);
  const series = Array.isArray(raw.price_series_7d) ? raw.price_series_7d.map(positive) : [];

  return {
    id,
    name: text(bcmr.name) ?? text(raw.display_name),
    symbol: text(meta.symbol, 20) ?? text(raw.display_symbol, 20),
    decimals: dec,
    iconUrl: safeUrl(uris.icon, ipfsGateway),
    websiteUrl: safeUrl(uris.web, ipfsGateway),
    priceBch: priceSats === null ? null : priceSats / SATS,
    priceUsd: priceSats === null ? null : positive(raw.price_now_usd),
    change24h: change(raw, "24h", firstPool),
    change7d: change(raw, "7d", firstPool),
    sparkline7d: series.length > 1 && !series.includes(null) ? (series as number[]) : null,
    tvlBch,
    tvlUsd: tvlBch === null || bchUsd === null ? null : tvlBch * bchUsd,
    firstPoolAt: firstPool,
    description: text(bcmr.description, 2000),
    links: Object.entries(uris).flatMap(([key, value]) => {
      const url = key === "icon" || key === "image" ? null : safeUrl(value, ipfsGateway);
      return url ? [{ label: key === "web" ? "website" : key.slice(0, 30), url }] : [];
    }),
    totalSupply: null,
    circulatingSupply: null,
    marketCapUsd: null,
  };
}

/** Returns the raw records from every page of the token list. */
export async function fetchTokenList(opts?: HttpOptions): Promise<unknown[]> {
  const all: unknown[] = [];
  for (let offset = 0; offset < 20 * PAGE; offset += PAGE) {
    const url = `${INDEXER}/cauldron/tokens/list_cached?limit=${PAGE}&offset=${offset}&by=tvl&order=desc`;
    const page = await getJson("Cauldron", url, opts);
    if (!Array.isArray(page)) throw new SourceError("Cauldron", "token list is not an array");
    all.push(...page);
    if (page.length < PAGE) break;
  }
  return all;
}

export async function fetchVolume24h(id: string, opts?: HttpOptions): Promise<number> {
  const body = await getJson("Cauldron", `${INDEXER}/cauldron/volume/${id}`, opts);
  const sats = isObject(body) ? nonNegative(body.volume_sats) : null;
  if (sats === null) throw new SourceError("Cauldron", "volume missing");
  return sats / SATS;
}

/** Price in satoshis per SMALLEST unit at a moment, or null if there was none. */
export async function fetchPriceAt(id: string, ts: number, opts?: HttpOptions): Promise<number | null> {
  const body = await getJson("Cauldron", `${INDEXER}/cauldron/price/${id}/at/${ts}`, opts);
  if (!isObject(body)) return null;
  const found = num(body.timestamp);
  if (found !== null && found > ts + 3600) return null; // answered with a later price
  return positive(body.price);
}

export const WINDOW: Record<Exclude<Timeframe, "max">, number> = {
  "12h": 43_200,
  "24h": 86_400,
  "3d": 259_200,
  "7d": 604_800,
  "1y": 31_536_000,
};
const STEP: Record<Exclude<Timeframe, "max">, number> = {
  "12h": 900,
  "24h": 900,
  "3d": 3600,
  "7d": 3600,
  "1y": 86_400,
};

export function candleRange(tf: Timeframe, firstPoolAt: number | null, now: number) {
  if (tf !== "max") {
    return { start: Math.max(now - WINDOW[tf], firstPoolAt ?? 0), end: now, step: STEP[tf] };
  }
  if (firstPoolAt === null) return null;
  const step = [3600, 14_400, 86_400, 604_800].find((s) => (now - firstPoolAt) / s <= 1000) ?? 604_800;
  return { start: firstPoolAt, end: now, step };
}

/** Candles in BCH per whole token. Malformed rows are skipped; gaps are left as gaps. */
export function parseCandles(body: unknown, dec: number): Candle[] {
  if (!isObject(body) || !Array.isArray(body.candlesticks)) {
    throw new SourceError("Cauldron", "candlesticks missing");
  }
  const scale = 10 ** dec / SATS;
  const byTime = new Map<number, Candle>();
  for (const row of body.candlesticks) {
    if (!isObject(row)) continue;
    const time = positive(row.time);
    const [open, high, low, close] = [row.open, row.high, row.low, row.close].map(positive);
    const volume = nonNegative(row.volume_sats);
    if (time === null || open === null || high === null || low === null || close === null || volume === null) continue;
    if (high < low) continue;
    byTime.set(time, {
      time,
      open: open * scale,
      high: high * scale,
      low: low * scale,
      close: close * scale,
      volumeBch: volume / SATS,
      trades: nonNegative(row.transaction_count) ?? 0,
    });
  }
  return [...byTime.values()].sort((a, b) => a.time - b.time);
}

export async function fetchCandles(
  token: Pick<Token, "id" | "decimals" | "firstPoolAt">,
  tf: Timeframe,
  opts?: HttpOptions,
  now = Math.floor(Date.now() / 1000),
  step?: number,
): Promise<Candle[]> {
  const range = candleRange(tf, token.firstPoolAt, now);
  if (token.decimals === null || range === null) return [];
  const url = `${INDEXER}/cauldron/price/${token.id}/candlesticks?start=${range.start}&end=${range.end}&stepsize=${step ?? range.step}`;
  return parseCandles(await getJson("Cauldron", url, opts), token.decimals);
}
