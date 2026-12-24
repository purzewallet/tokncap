import { createCache } from "../../../lib/cache";
import { loadMarket } from "../../../lib/api/merge";
import { changeStats, volumeStats } from "../../../lib/stats";
import config from "../../../public/config.json";
import type { Timeframe } from "../../../types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const cache = createCache<unknown>(300_000);
const TIMEFRAMES: Timeframe[] = ["12h", "24h", "3d", "7d", "1y", "max"];

/** GET /api/stats?metric=volume  |  /api/stats?metric=change&timeframe=3d */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const metric = params.get("metric");
  const tf = params.get("timeframe") as Timeframe;
  if (metric !== "volume" && !(metric === "change" && TIMEFRAMES.includes(tf))) {
    return Response.json({ error: "invalid metric or timeframe" }, { status: 400 });
  }
  try {
    const result = await cache(metric === "volume" ? "volume" : `change:${tf}`, async () => {
      const market = await loadMarket(config.ipfsGateway);
      const stats =
        metric === "volume"
          ? await volumeStats(market.tokens)
          : await changeStats(market.tokens, tf, market.rate?.usd ?? null);
      // Do not cache a mostly failed run over good data.
      if (stats.requested > 0 && stats.failed > stats.requested / 2) {
        throw new Error(`Cauldron: ${stats.failed} of ${stats.requested} requests failed`);
      }
      return stats;
    });
    return Response.json(result, {
      headers: { "Cache-Control": result.stale ? "no-store" : "public, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 502 });
  }
}
