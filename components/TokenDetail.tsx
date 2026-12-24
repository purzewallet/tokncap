"use client";

import { faCalendarDay, faChartColumn, faCode, faHashtag, faLink, faLock, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { candleRange, fetchCandles, fetchVolume24h } from "../lib/api/cauldron";
import { loadMarket } from "../lib/api/merge";
import { formatAmount, formatPrice } from "../lib/format";
import { changeStats } from "../lib/stats";
import { categoryId } from "../lib/validate";
import type { Currency, Timeframe } from "../types";
import { ErrorBanner, TableSkeleton } from "./LoadingStates";
import VerifiedBadge from "./VerifiedBadge";
import { useConfig } from "./Providers";
import Donate from "./Donate";
import PriceChart from "./PriceChart";
import RepoLink from "./RepoLink";
import Transactions from "./Transactions";
import ThemeToggle from "./ThemeToggle";
import TimeframeTabs from "./TimeframeTabs";
import TokenInfo from "./TokenInfo";
import { ChangeValue, Logo } from "./TokenBits";

const STEPS: [string, number][] = [["15 min", 900], ["1 hour", 3600], ["4 hours", 14_400], ["1 day", 86_400], ["1 week", 604_800]];

/** One token. `embed` is the compact card meant for an iframe on another site. */
export default function TokenDetail({ embed = false }: { embed?: boolean }) {
  const { config } = useConfig();
  // Providers renders children only in the browser, so window is available.
  const [params] = useState(() => new URLSearchParams(window.location.search));
  const id = categoryId(params.get("id"));
  const [currency, setCurrency] = useState<Currency>(
    params.get("currency")?.toUpperCase() === "BCH" ? "BCH" : params.has("currency") ? "USD" : config.defaultCurrency,
  );
  const [timeframe, setTimeframe] = useState<Timeframe>(
    (config.timeframes as string[]).includes(params.get("tf") ?? "") ? (params.get("tf") as Timeframe) : config.defaultTimeframe,
  );
  const [copied, setCopied] = useState("");
  // The full page always shows details; an embed opts in with ?info=1 so existing embeds keep their size.
  const details = !embed || params.get("info") === "1";
  const [step, setStep] = useState(0); // candle size in seconds, 0 = automatic

  const every = config.refreshIntervalSeconds * 1000;
  const market = useQuery({ queryKey: ["market"], queryFn: () => loadMarket(config.ipfsGateway), refetchInterval: every });
  const token = market.data?.tokens.find((t) => t.id === id);
  const rate = market.data?.rate?.usd ?? null;

  const candles = useQuery({
    queryKey: ["candles", id, timeframe, step],
    queryFn: () => fetchCandles(token!, timeframe, undefined, undefined, step || undefined),
    enabled: Boolean(token),
    placeholderData: (previous) => previous, // keeps chart tools and levels while switching
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  const volume = useQuery({ queryKey: ["vol", id], queryFn: () => fetchVolume24h(id!), enabled: Boolean(token), staleTime: 300_000 });
  const listed = timeframe === "24h" || timeframe === "7d";
  const computed = useQuery({
    queryKey: ["tokenChange", id, timeframe],
    queryFn: async () => (await changeStats([token!], timeframe, rate)).values[id!],
    enabled: Boolean(token) && !listed,
    staleTime: 300_000,
  });

  if (!id) return <div className="p-4"><ErrorBanner message="This link has no valid token category ID." /></div>;
  if (!market.data && !market.isError) return <TableSkeleton />;
  if (!token) {
    const message = market.isError ? (market.error as Error).message : "No Cauldron pool was found for this token.";
    return <div className="p-4"><ErrorBanner message={message} onRetry={() => market.refetch()} /></div>;
  }

  const key = currency === "USD" ? "usd" : "bch";
  const change = (timeframe === "24h" ? token.change24h : timeframe === "7d" ? token.change7d : computed.data)?.[key] ?? null;
  const vol = volume.data ?? null;
  const stats: [string, string, IconDefinition][] = [
    ["TVL", formatAmount(currency === "USD" ? token.tvlUsd : token.tvlBch, currency), faLock],
    ["24h vol", formatAmount(vol === null || currency === "BCH" ? vol : rate === null ? null : vol * rate, currency), faChartColumn],
  ];
  if (details) {
    stats.push(
      ["First pool", token.firstPoolAt ? new Date(token.firstPoolAt * 1000).toLocaleDateString() : "N/A", faCalendarDay],
      ["Decimals", String(token.decimals ?? "N/A"), faHashtag],
    );
  }

  // Offer only candle sizes that give a readable number of candles for this range.
  const fits = (s: number) => {
    const r = candleRange(timeframe, token.firstPoolAt, Math.floor(Date.now() / 1000));
    return r !== null && (r.end - r.start) / s >= 10 && (r.end - r.start) / s <= 2000;
  };

  const points = (candles.data ?? []).map((c) => c.close);
  const min = Math.min(...points);
  const max = Math.max(...points);
  const line = points
    .map((v, i) => `${(i / (points.length - 1)) * 100},${max > min ? 38 - ((v - min) / (max - min)) * 36 : 20}`)
    .join(" ");

  const page = `${window.location.origin}/token?id=${id}`;
  const code = `<iframe src="${window.location.origin}/embed?id=${id}&theme=dark" width="100%" height="360" style="border:0;max-width:480px" loading="lazy" title="ToknCap token price"></iframe>`;
  const copy = (label: string, value: string) =>
    navigator.clipboard.writeText(value).then(
      () => setCopied(label),
      () => window.prompt(label, value),
    );
  const button = "h-10 flex-1 rounded-lg border border-border px-2 text-xs";

  return (
    <main className={embed ? "space-y-3 p-3" : "mx-auto max-w-2xl space-y-2 p-2 md:space-y-4 md:p-4"}>
      {!embed && (
        <nav className="flex items-center justify-between">
          <a href="/" className="flex items-center gap-2 font-bold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={config.logoUrl} alt="" width={24} height={24} />
            {config.appName}
          </a>
          <span className="flex items-center gap-2">
            <select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} aria-label="Currency" className="h-9 rounded-lg border border-border bg-card px-2 text-sm">
              <option>USD</option>
              <option>BCH</option>
            </select>
            <ThemeToggle />
            <Donate />
            <RepoLink className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border" />
          </span>
        </nav>
      )}

      <section className="flex items-center gap-2">
        <Logo key={token.id} token={token} size={embed ? 32 : 36} />
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center text-sm font-bold md:text-base">
            <span className="truncate">{token.name ?? "Unnamed token"}</span>
            <VerifiedBadge id={token.id} />
          </h1>
          <p className="text-xs text-textMuted">{token.symbol ?? "?"}</p>
        </div>
        <div className="text-right text-sm">
          <p className="text-lg font-bold leading-tight">{formatPrice(currency === "USD" ? token.priceUsd : token.priceBch, currency)}</p>
          <ChangeValue value={change} />
        </div>
      </section>

      <div className="flex gap-1">
        <div className="min-w-0 flex-1">
          <TimeframeTabs options={config.timeframes as Timeframe[]} value={timeframe} onChange={(t) => { setTimeframe(t); setStep(0); }} />
        </div>
        {!embed && config.enableChart && (
          <select value={step} onChange={(e) => setStep(Number(e.target.value))} aria-label="Candle size" className="w-20 shrink-0 rounded-lg border border-border bg-card px-1 text-sm">
            <option value={0}>Auto</option>
            {STEPS.filter(([, s]) => fits(s)).map(([label, s]) => (
              <option key={s} value={s}>{label}</option>
            ))}
          </select>
        )}
      </div>

      {!embed && config.enableChart && (
        <div className="rounded-xl border border-border bg-card p-1.5">
          {candles.data?.length ? (
            <PriceChart key={token.id} candles={candles.data} view={`${timeframe}-${step}-${candles.isPlaceholderData}`} />
          ) : (
            <p className="flex h-56 items-center justify-center text-sm text-textMuted">
              {candles.isFetching ? "Loading chart…" : candles.isError ? "Chart could not be loaded." : "No trades in this period."}
            </p>
          )}
        </div>
      )}

      {embed && config.enableChart && (
        <figure className="rounded-xl border border-border bg-card p-2">
          {points.length > 1 ? (
            <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-28 w-full text-primary" role="img" aria-label={`${timeframe} price chart in BCH`}>
              <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
          ) : (
            <p className="flex h-28 items-center justify-center text-sm text-textMuted">
              {candles.isFetching ? "Loading chart…" : candles.isError ? "Chart could not be loaded." : "No trades in this period."}
            </p>
          )}
          {points.length > 1 && (
            <figcaption className="flex justify-between text-xs text-textMuted">
              <span>Low {formatPrice(min, "BCH")}</span>
              <span>High {formatPrice(max, "BCH")}</span>
            </figcaption>
          )}
        </figure>
      )}

      <dl className={`grid gap-1 rounded-xl border border-border bg-card p-2 text-xs ${embed && !details ? "grid-cols-2" : "grid-cols-4"}`}>
        {stats.map(([label, value, icon]) => (
          <div key={label} className="min-w-0">
            <dt className="truncate text-[11px] text-textMuted">
              <FontAwesomeIcon icon={icon} className="mr-1 text-primary" />
              {label}
            </dt>
            <dd className="truncate font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      {!embed && (
        <a href={`https://purze.pages.dev/?swap=${id}`} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
          Swap in Purze
        </a>
      )}

      {details && <TokenInfo token={token} />}

      {!embed && <Transactions key={token.id} id={token.id} />}

      {!embed && <a href="/about" className="block text-center text-xs text-textMuted underline">About {config.appName}</a>}

      {embed ? (
        <a href={page} target="_blank" rel="noopener" className="block text-right text-xs text-textMuted underline">
          View on {config.appName}
        </a>
      ) : (
        <section className="space-y-2">
          <div className="flex gap-2">
            <button className={button} onClick={() => copy("Link", page)}><FontAwesomeIcon icon={faLink} className="mr-2" />{copied === "Link" ? "Link copied" : "Copy link"}</button>
            <button className={button} onClick={() => copy("Embed code", code)}><FontAwesomeIcon icon={faCode} className="mr-2" />{copied === "Embed code" ? "Embed code copied" : "Copy embed code"}</button>
          </div>
          <details className="rounded-lg border border-border bg-card p-2 text-xs">
            <summary>Show embed code</summary>
            <pre className="mt-2 whitespace-pre-wrap break-all">{code}</pre>
          </details>
        </section>
      )}
    </main>
  );
}
