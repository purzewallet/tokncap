// Runs the data layer against the real APIs: npm run check:live
import { loadMarket } from "../lib/api/merge";
import { fetchCandles } from "../lib/api/cauldron";
import { fetchBchUsdAt } from "../lib/api/price";
import { fetchGuanaco } from "../lib/api/guanaco";
import { changeStats, volumeStats } from "../lib/stats";
import config from "../public/config.json";
import type { Timeframe } from "../types";

async function step(name: string, fn: () => Promise<string>) {
  const t = Date.now();
  try {
    console.log(`OK   ${name}: ${await fn()} (${Date.now() - t} ms)`);
  } catch (err) {
    console.log(`FAIL ${name}: ${(err as Error).message}`);
    process.exitCode = 1;
  }
}

async function main() {
  const market = await loadMarket(config.ipfsGateway);
  const { tokens, rate } = market;
  const count = (f: (t: (typeof tokens)[number]) => boolean) => tokens.filter(f).length;
  console.log(`OK   tokens: ${tokens.length}, rejected ${market.rejected}, BCH/USD ${rate?.usd ?? "unavailable"}`);
  console.log(`     no decimals ${count((t) => t.decimals === null)}, no name ${count((t) => !t.name)}, no icon ${count((t) => !t.iconUrl)}`);
  console.table(tokens.slice(0, 5).map((t) => ({ symbol: t.symbol, priceUsd: t.priceUsd, tvlUsd: Math.round(t.tvlUsd ?? NaN), chg24h: t.change24h.usd })));

  const top = tokens[0];
  for (const tf of config.timeframes as Timeframe[]) {
    await step(`candles ${tf}`, async () => {
      const c = await fetchCandles(top, tf);
      return `${c.length} candles, ${c.filter((x) => x.trades === 0).length} with no trades`;
    });
  }
  await step("24h volume, all tokens", async () => {
    const s = await volumeStats(tokens);
    return `${s.requested - s.failed}/${s.requested}`;
  });
  for (const tf of ["3d", "max"] as Timeframe[]) {
    await step(`change ${tf}, all tokens`, async () => {
      const s = await changeStats(tokens, tf, rate?.usd ?? null);
      const v = Object.values(s.values);
      return `${v.filter((x) => x?.bch != null).length} values, ${v.filter((x) => x?.usd != null).length} in USD, ${s.failed} failed`;
    });
  }
  for (const days of [1, 30, 180, 365, 730]) {
    await step(`BCH/USD ${days}d ago`, async () => {
      const r = await fetchBchUsdAt(Math.floor(Date.now() / 1000) - days * 86400);
      return `${r.usd} at ${new Date(r.timestamp * 1000).toISOString()}`;
    });
  }
  // Why do some "max" changes have no USD value?
  await step("max USD gaps", async () => {
    const s = await changeStats(tokens, "max", rate?.usd ?? null);
    const months = new Map<string, [number, number]>();
    const samples: number[] = [];
    for (const t of tokens) {
      if (s.values[t.id]?.bch == null || t.firstPoolAt === null) continue;
      const month = new Date(t.firstPoolAt * 1000).toISOString().slice(0, 7);
      const row = months.get(month) ?? [0, 0];
      row[s.values[t.id]!.usd == null ? 1 : 0]++;
      months.set(month, row);
      if (s.values[t.id]!.usd == null && samples.length < 5) samples.push(t.firstPoolAt);
    }
    console.log("     first-pool month: with USD / without");
    for (const [m, [a, b]] of [...months].sort()) console.log(`     ${m}: ${a} / ${b}`);
    for (const at of samples) {
      const res = await fetch(`https://indexer.riften.net/oracle/delphi/closest?timestamp=${at}`);
      console.log(`     asked ${at}: HTTP ${res.status} ${(await res.text()).slice(0, 330)}`);
    }
    return "done";
  });
  // Candidate backup rate source; only reported, not used by the app.
  try {
    const res = await fetch("https://bchexplorer.cash/api/v1/prices", {
      headers: { Origin: "https://tokncap.example" },
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.text()).slice(0, 200);
    console.log(`INFO bchexplorer: HTTP ${res.status}, cors=${res.headers.get("access-control-allow-origin")}, ${body}`);
  } catch (err) {
    console.log(`INFO bchexplorer: ${(err as Error).message}`);
  }
  await step("Guanaco", async () => `${(await fetchGuanaco()).size} tokens`);
}

main().catch((err) => {
  console.log(`FAIL token list: ${err.message}`);
  process.exitCode = 1;
});
