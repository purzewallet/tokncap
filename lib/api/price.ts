import type { BchRate } from "../../types";
import { isObject, positive } from "../validate";
import { getJson, SourceError, type HttpOptions } from "./http";
import { INDEXER } from "./cauldron";

const MAX_AGE = 2 * 3600;

export function parseRate(body: unknown, now: number): BchRate {
  const cents = isObject(body) ? positive(body.oracle_price) : null;
  const timestamp = isObject(body) ? positive(body.oracle_timestamp) : null;
  if (cents === null || timestamp === null) throw new SourceError("Oracle", "no BCH/USD price");
  return { usd: cents / 100, timestamp, stale: now - timestamp > MAX_AGE };
}

// Legacy Delphi contract (no longer updated), used for older timestamps.
const DELPHI_V1 = "d0d46f5cbd82188acede0d3e49c75700c19cb8331a30101f0bb6a260066ac972";
const MAX_GAP = 6 * 3600;

/** Latest BCH/USD from the current oracle. */
export async function fetchBchUsd(opts?: HttpOptions): Promise<BchRate> {
  const body = await getJson("Oracle", `${INDEXER}/oracle/delphi/closest`, opts);
  return parseRate(body, Math.floor(Date.now() / 1000));
}

/** BCH/USD at a past moment. Rejects "closest" answers that are far from it. */
export async function fetchBchUsdAt(at: number, opts?: HttpOptions): Promise<BchRate> {
  let failure: unknown = new SourceError("Oracle", "no BCH/USD price near that time");
  for (const contract of ["", `token_id=${DELPHI_V1}&`]) {
    try {
      const url = `${INDEXER}/oracle/delphi/closest?${contract}timestamp=${at}`;
      const rate = parseRate(await getJson("Oracle", url, opts), at);
      if (Math.abs(rate.timestamp - at) <= MAX_GAP) return rate;
    } catch (err) {
      failure = err;
    }
  }
  throw failure;
}
