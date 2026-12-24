export type Timeframe = "12h" | "24h" | "3d" | "7d" | "1y" | "max";
export type Currency = "USD" | "BCH";

/** null always means "unknown". It is never used to mean zero. */
export interface Change {
  bch: number | null; // percent
  usd: number | null; // percent
}

export interface Token {
  id: string; // 64-char lowercase category ID
  name: string | null;
  symbol: string | null;
  decimals: number | null;
  iconUrl: string | null;
  websiteUrl: string | null;
  priceBch: number | null;
  priceUsd: number | null;
  change24h: Change;
  change7d: Change;
  sparkline7d: number[] | null; // relative prices from Cauldron
  tvlBch: number | null; // both sides of all Cauldron pools
  tvlUsd: number | null;
  firstPoolAt: number | null; // unix seconds
  description: string | null;
  links: { label: string; url: string }[]; // BCMR uris except the icon
  totalSupply: number | null; // no verified source yet
  circulatingSupply: number | null; // no verified source yet
  marketCapUsd: number | null;
}

export interface BchRate {
  usd: number;
  timestamp: number; // unix seconds
  stale: boolean;
}

export interface SourceStatus {
  ok: boolean;
  stale: boolean;
  updatedAt: number | null; // ms
  error: string | null;
}

export interface MarketSnapshot {
  tokens: Token[];
  rate: BchRate | null;
  sources: { cauldron: SourceStatus; oracle: SourceStatus };
  rejected: number; // records dropped by validation
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number; // BCH per whole token
  volumeBch: number;
  trades: number;
}

export interface GuanacoMarket {
  poolCount: number;
  liquidityBch: number | null; // both sides
  volume24hBch: number | null;
  volume7dBch: number | null;
  volume30dBch: number | null;
}
