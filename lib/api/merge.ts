import type { BchRate, MarketSnapshot, SourceStatus, Token } from "../../types";
import { createCache, type Cached } from "../cache";
import { fetchTokenList, parseToken } from "./cauldron";
import { fetchBchUsd } from "./price";
import type { HttpOptions } from "./http";

/** Validate and de-duplicate by category ID (the larger pool record wins). */
export function buildTokens(raw: unknown[], ipfsGateway: string, rate: BchRate | null) {
  const byId = new Map<string, Token>();
  let rejected = 0;
  for (const item of raw) {
    const token = parseToken(item, ipfsGateway, rate?.usd ?? null);
    if (!token) {
      rejected++;
      continue;
    }
    const seen = byId.get(token.id);
    if (seen) console.warn(`[ToknCap] duplicate token ${token.id}`);
    if (!seen || (token.tvlBch ?? -1) > (seen.tvlBch ?? -1)) byId.set(token.id, token);
  }
  return { tokens: [...byId.values()], rejected };
}

const listCache = createCache<unknown[]>(55_000);
const rateCache = createCache<BchRate>(55_000);

const status = <T>(r: PromiseSettledResult<Cached<T>>): SourceStatus =>
  r.status === "fulfilled"
    ? { ok: !r.value.error, stale: r.value.stale, updatedAt: r.value.updatedAt, error: r.value.error }
    : { ok: false, stale: false, updatedAt: null, error: (r.reason as Error).message };

/** Throws only when there is no token data at all (first load with Cauldron down). */
export async function loadMarket(ipfsGateway: string, force = false, opts?: HttpOptions): Promise<MarketSnapshot> {
  // A manual refresh also bypasses the browser's 60-second HTTP cache.
  if (force && !opts) opts = { fetchImpl: (url, init) => fetch(url, { ...init, cache: "no-store" }) };
  const [list, rate] = await Promise.allSettled([
    listCache("list", () => fetchTokenList(opts), force),
    rateCache("rate", () => fetchBchUsd(opts), force),
  ]);
  if (list.status === "rejected") throw list.reason;
  const bchRate = rate.status === "fulfilled" ? rate.value.value : null;
  return {
    ...buildTokens(list.value.value, ipfsGateway, bchRate),
    rate: bchRate,
    sources: { cauldron: status(list), oracle: status(rate) },
  };
}
