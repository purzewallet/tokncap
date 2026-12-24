import type { Change, Currency, Timeframe, Token } from "../types";

export type SortKey = "tvl" | "price" | "name" | "change" | "volume" | "marketCap";
export type SortDirection = "asc" | "desc";

/** A token with every value resolved for the chosen currency and timeframe. */
export interface Row {
  token: Token;
  price: number | null;
  change: number | null;
  tvl: number | null;
  volume: number | null;
  marketCap: number | null;
}

export function buildRows(
  tokens: Token[],
  opts: {
    currency: Currency;
    timeframe: Timeframe;
    bchUsd: number | null;
    volumeBch?: Record<string, number | null>;
    changes?: Record<string, Change | null>;
  },
): Row[] {
  const { currency, timeframe, bchUsd, volumeBch, changes } = opts;
  const usd = currency === "USD";
  const key = usd ? "usd" : "bch";
  return tokens.map((token) => {
    const change =
      timeframe === "24h" ? token.change24h : timeframe === "7d" ? token.change7d : changes?.[token.id];
    const volume = volumeBch?.[token.id] ?? null;
    return {
      token,
      price: usd ? token.priceUsd : token.priceBch,
      change: change?.[key] ?? null,
      tvl: usd ? token.tvlUsd : token.tvlBch,
      volume: volume === null || !usd ? volume : bchUsd === null ? null : volume * bchUsd,
      marketCap:
        usd || token.marketCapUsd === null ? token.marketCapUsd : bchUsd === null ? null : token.marketCapUsd / bchUsd,
    };
  });
}

export function filterRows(
  rows: Row[],
  f: { query: string; minTvlUsd: number; featuredOnly: boolean; featured: string[]; hidden: string[] },
): Row[] {
  const q = f.query.trim().toLowerCase();
  const hidden = new Set(f.hidden);
  const featured = new Set(f.featured);
  return rows.filter(({ token }) => {
    if (hidden.has(token.id)) return false;
    if (f.featuredOnly && !featured.has(token.id)) return false;
    // Unknown TVL cannot pass a minimum.
    if (f.minTvlUsd > 0 && (token.tvlUsd === null || token.tvlUsd < f.minTvlUsd)) return false;
    return !q || [token.name, token.symbol, token.id].some((v) => v?.toLowerCase().includes(q));
  });
}

export type VerificationFilter = "all" | "verified" | "unverified";

export function filterByVerification(rows: Row[], filter: VerificationFilter, verified: ReadonlyMap<string, unknown> | undefined) {
  if (filter === "all" || !verified) return rows;
  return rows.filter(({ token }) => verified.has(token.id) === (filter === "verified"));
}

/** Missing values stay at the bottom in both directions. */
export function sortRows(rows: Row[], key: SortKey, direction: SortDirection): Row[] {
  const value = (r: Row) => (key === "name" ? (r.token.name ?? r.token.symbol) : r[key]);
  const sign = direction === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = value(a);
    const y = value(b);
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    const order = typeof x === "string" ? x.localeCompare(y as string) : x - (y as number);
    return order * sign;
  });
}
