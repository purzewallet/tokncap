import type { Currency } from "../types";

export const NA = "N/A";

const significant = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 4 });
const fixed = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });

const unit = (s: string, c: Currency) => (c === "USD" ? `$${s}` : `${s} BCH`);

export function formatPrice(v: number | null, c: Currency): string {
  if (v === null) return NA;
  return unit(v >= 1000 ? fixed.format(v) : significant.format(v), c);
}

export function formatAmount(v: number | null, c: Currency): string {
  if (v === null) return NA;
  return unit(v !== 0 && Math.abs(v) < 1 ? significant.format(v) : compact.format(v), c);
}

export function formatPercent(v: number | null): string {
  if (v === null) return NA;
  const s = Math.abs(v) >= 1000 ? compact.format(v) : fixed.format(v);
  return `${v > 0 ? "+" : ""}${s}%`;
}

export const shortId = (id: string) => `${id.slice(0, 6)}…${id.slice(-4)}`;
