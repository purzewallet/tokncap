import type { GuanacoMarket } from "../../types";
import { categoryId, isObject, nonNegative } from "../validate";
import { getJson, SourceError, type HttpOptions } from "./http";

const BASE = "https://api.guanaco.fi/v1";
const SATS = 1e8;
const empty = (): GuanacoMarket => ({
  poolCount: 0,
  liquidityBch: null,
  volume24hBch: null,
  volume7dBch: null,
  volume30dBch: null,
});

const bch = (v: unknown) => {
  const n = nonNegative(v);
  return n === null ? null : n / SATS;
};

export function parseGuanaco(pools: unknown[], history: unknown): Map<string, GuanacoMarket> {
  if (!isObject(history) || !Array.isArray(history.assets)) {
    throw new SourceError("Guanaco", "market history has no assets");
  }
  const out = new Map<string, GuanacoMarket>();
  const entry = (id: string) => out.get(id) ?? out.set(id, empty()).get(id)!;

  const sats = new Map<string, number>();
  const broken = new Set<string>();
  for (const p of pools) {
    if (!isObject(p)) continue;
    const id = categoryId(p.category);
    if (!id) continue;
    entry(id).poolCount++;
    const value = nonNegative(p.satoshis);
    if (value === null) broken.add(id);
    else sats.set(id, (sats.get(id) ?? 0) + value);
  }
  // One unreadable pool makes that token's total unknown rather than too small.
  for (const [id, value] of sats) if (!broken.has(id)) entry(id).liquidityBch = (value * 2) / SATS;

  for (const a of history.assets) {
    if (!isObject(a)) continue;
    const id = categoryId(a.category);
    if (!id) continue;
    Object.assign(entry(id), {
      volume24hBch: bch(a.volume24hSatoshis),
      volume7dBch: bch(a.volume7dSatoshis),
      volume30dBch: bch(a.volume30dSatoshis),
    });
  }
  return out;
}

export async function fetchGuanaco(opts?: HttpOptions): Promise<Map<string, GuanacoMarket>> {
  const pools: unknown[] = [];
  for (let offset = 0; offset < 20_000; offset += 1000) {
    const body = await getJson("Guanaco", `${BASE}/pools?protocol=guanaco&limit=1000&offset=${offset}`, opts);
    if (!isObject(body) || !Array.isArray(body.pools)) throw new SourceError("Guanaco", "pools missing");
    pools.push(...body.pools);
    const total = nonNegative(body.total) ?? 0;
    if (body.pools.length === 0 || pools.length >= total) break;
  }
  return parseGuanaco(pools, await getJson("Guanaco", `${BASE}/market-history?protocol=guanaco`, opts));
}
