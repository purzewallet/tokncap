import type { Change, Timeframe, Token } from "../types";
import { fetchPriceAt, fetchVolume24h, WINDOW } from "./api/cauldron";
import { fetchBchUsdAt } from "./api/price";
import { mapLimit, type HttpOptions } from "./api/http";

const CONCURRENCY = 8;
const SATS = 1e8;

export async function volumeStats(tokens: Token[], opts?: HttpOptions) {
  const { results, failed } = await mapLimit(tokens, CONCURRENCY, (t) => fetchVolume24h(t.id, opts));
  return { values: Object.fromEntries(tokens.map((t, i) => [t.id, results[i]])), failed, requested: tokens.length };
}

export async function changeStats(
  tokens: Token[],
  tf: Timeframe,
  rateNow: number | null,
  opts?: HttpOptions,
  now = Math.floor(Date.now() / 1000),
) {
  const start = (t: Token) => {
    if (tf === "max") return t.firstPoolAt;
    const ts = now - WINDOW[tf];
    return t.firstPoolAt !== null && t.firstPoolAt <= ts ? ts : null;
  };
  const usable = tokens.filter((t) => t.priceBch !== null && t.decimals !== null && start(t) !== null);

  // Historic BCH/USD: one call for a shared window, one per token for "max".
  const lookups = new Map<number, Promise<number>>();
  const rateAt = (ts: number) => {
    const hour = ts - (ts % 3600);
    let found = lookups.get(hour);
    if (!found) lookups.set(hour, (found = fetchBchUsdAt(hour, opts).then((r) => r.usd)));
    return found;
  };
  const shared = tf === "max" ? null : await rateAt(now - WINDOW[tf]).catch(() => null);

  const { results, failed } = await mapLimit(usable, CONCURRENCY, async (t): Promise<Change> => {
    const ts = start(t)!;
    const past = await fetchPriceAt(t.id, ts, opts);
    if (past === null) return { bch: null, usd: null };
    const current = (t.priceBch! * SATS) / 10 ** t.decimals!; // back to sats per smallest unit
    const ratio = current / past;
    const then = tf === "max" ? await rateAt(ts).catch(() => null) : shared;
    return {
      bch: (ratio - 1) * 100,
      usd: rateNow === null || then === null ? null : ((ratio * rateNow) / then - 1) * 100,
    };
  });

  const values: Record<string, Change | null> = Object.fromEntries(tokens.map((t) => [t.id, null]));
  usable.forEach((t, i) => (values[t.id] = results[i]));
  return { values, failed, requested: usable.length };
}
