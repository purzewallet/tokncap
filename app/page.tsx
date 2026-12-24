"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { faArrowDownWideShort, faArrowUpShortWide, faStar } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useMemo, useState } from "react";
import Header from "../components/Header";
import { EmptyState, ErrorBanner, TableSkeleton } from "../components/LoadingStates";
import { useConfig } from "../components/Providers";
import TimeframeTabs from "../components/TimeframeTabs";
import TokenCards from "../components/TokenCard";
import TokenTable from "../components/TokenTable";
import { useVerified } from "../components/useVerified";
import { loadMarket } from "../lib/api/merge";
import { changeStats, volumeStats } from "../lib/stats";
import { buildRows, filterByVerification, filterRows, sortRows, type SortDirection, type SortKey, type VerificationFilter } from "../lib/view";
import type { Currency, Timeframe } from "../types";

/** Computed in the browser: one request per token is far over a Cloudflare Function's limit. */
async function getStats(ipfsGateway: string, timeframe?: Timeframe) {
  const market = await loadMarket(ipfsGateway);
  const stats = timeframe
    ? await changeStats(market.tokens, timeframe, market.rate?.usd ?? null)
    : await volumeStats(market.tokens);
  // Do not replace good data with a mostly failed run.
  if (stats.requested > 0 && stats.failed > stats.requested / 2) {
    throw new Error(`Cauldron: ${stats.failed} of ${stats.requested} requests failed`);
  }
  return { value: stats };
}

export default function Page() {
  const { config, problems } = useConfig();
  const client = useQueryClient();
  const [query, setQuery] = useState("");
  const [currency, setCurrency] = useState<Currency>(config.defaultCurrency);
  const [timeframe, setTimeframe] = useState<Timeframe>(config.defaultTimeframe);
  const [sort, setSort] = useState<SortKey>(config.defaultSort as SortKey);
  const [direction, setDirection] = useState<SortDirection>(config.defaultSortDirection as SortDirection);
  const [minTvl, setMinTvl] = useState(config.minTVL);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [verification, setVerification] = useState<VerificationFilter>("all");
  const verified = useVerified();

  const interval = config.refreshIntervalSeconds * 1000;
  const market = useQuery({
    queryKey: ["market"],
    queryFn: () => loadMarket(config.ipfsGateway),
    refetchInterval: interval,
  });
  const volume = useQuery({
    queryKey: ["volume"],
    queryFn: async () => {
      const { value } = await getStats(config.ipfsGateway);
      return { value: value as Awaited<ReturnType<typeof volumeStats>> };
    },
    refetchInterval: 300_000,
    staleTime: 300_000,
  });
  const needsStats = timeframe !== "24h" && timeframe !== "7d";
  const changes = useQuery({
    queryKey: ["change", timeframe],
    queryFn: async () => {
      const { value } = await getStats(config.ipfsGateway, timeframe);
      return { value: value as Awaited<ReturnType<typeof changeStats>> };
    },
    enabled: needsStats,
    refetchInterval: 300_000,
    staleTime: 300_000,
  });

  const rows = useMemo(() => {
    const all = buildRows(market.data?.tokens ?? [], {
      currency,
      timeframe,
      bchUsd: market.data?.rate?.usd ?? null,
      volumeBch: volume.data?.value?.values,
      changes: changes.data?.value?.values,
    });
    const filtered = filterRows(all, {
      query,
      minTvlUsd: minTvl,
      featuredOnly,
      featured: config.featuredTokens,
      hidden: config.showHiddenTokens ? [] : config.hiddenTokens,
    });
    return sortRows(filterByVerification(filtered, verification, verified.data?.tokens), sort, direction);
  }, [market.data, volume.data, changes.data, currency, timeframe, query, minTvl, featuredOnly, sort, direction, config, verification, verified.data]);

  const pages = Math.max(1, Math.ceil(rows.length / config.tokensPerPage));
  const current = Math.min(page, pages);
  const firstRank = (current - 1) * config.tokensPerPage + 1;
  const visible = rows.slice(firstRank - 1, firstRank - 1 + config.tokensPerPage);

  const onSort = (key: SortKey) => {
    if (key === sort) setDirection(direction === "asc" ? "desc" : "asc");
    else {
      setSort(key);
      setDirection(key === "name" ? "asc" : "desc");
    }
    setPage(1);
  };
  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };
  const refresh = async () => {
    await client.fetchQuery({ queryKey: ["market"], queryFn: () => loadMarket(config.ipfsGateway, true), staleTime: 0 }).catch(() => {});
    void client.invalidateQueries({ queryKey: ["spark"] });
  };

  const source = market.data?.sources;
  const stale = Boolean(source?.cauldron.stale || (market.isError && market.data));
  const list = { rows: visible, firstRank, currency, timeframe, volumeLoading: volume.isLoading };
  const failed = [volume.data?.value?.failed, needsStats ? changes.data?.value?.failed : 0].some((n) => (n ?? 0) > 0);

  return (
    <>
      <Header
        query={query}
        onQuery={reset(setQuery)}
        currency={currency}
        onCurrency={setCurrency}
        onRefresh={refresh}
        refreshing={market.isFetching}
        updatedAt={source?.cauldron.updatedAt ?? null}
        nextAt={market.dataUpdatedAt ? market.dataUpdatedAt + interval : null}
        stale={stale}
      />
      <main className="mx-auto max-w-7xl space-y-2 p-2 md:space-y-3 md:p-4">
        {config.demoMode && <ErrorBanner message="demoMode is not available yet. This is live data." />}
        {problems.length > 0 && <ErrorBanner message={`config.json: ${problems.join("; ")}`} />}
        {(market.isError || source?.cauldron.error) && (
          <ErrorBanner message={`Cauldron: ${source?.cauldron.error ?? (market.error as Error).message}`} onRetry={refresh} />
        )}
        {source?.oracle.error && <ErrorBanner message={`BCH/USD oracle: ${source.oracle.error}`} onRetry={refresh} />}
        {market.data?.rate?.stale && <ErrorBanner message="The BCH/USD rate is more than 2 hours old." />}
        {volume.isError && <ErrorBanner message={`Volume unavailable: ${(volume.error as Error).message}`} onRetry={() => volume.refetch()} />}
        {needsStats && changes.isError && <ErrorBanner message={`${timeframe} change unavailable: ${(changes.error as Error).message}`} onRetry={() => changes.refetch()} />}

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <TimeframeTabs options={config.timeframes as Timeframe[]} value={timeframe} onChange={reset(setTimeframe)} />
          {needsStats && changes.isLoading && <span className="text-textMuted">Calculating {timeframe} change…</span>}
          {failed && <span className="text-textMuted">Some values could not be loaded.</span>}
          <select value={verification} onChange={(e) => reset(setVerification)(e.target.value as VerificationFilter)} disabled={!verified.data} aria-label="Verification filter" className="h-10 rounded-lg border border-border bg-card px-2 text-base md:text-sm">
            <option value="all">All</option>
            <option value="verified">Verified only</option>
            <option value="unverified">Unverified only</option>
          </select>
          {verified.data?.generatedAt && (
            <span className="text-xs text-textMuted">Verification list updated {new Date(verified.data.generatedAt).toLocaleString()}</span>
          )}
          {verified.isError && <span className="text-xs text-textMuted">Verification list could not be loaded.</span>}
          <div className="flex w-full items-center gap-2 md:ml-auto md:w-auto">
            <select value={sort} onChange={(e) => onSort(e.target.value as SortKey)} aria-label="Sort by" className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-card px-2 text-base md:hidden">
              <option value="tvl">TVL</option>
              <option value="price">Price</option>
              <option value="name">Name</option>
              <option value="change">Change</option>
              <option value="volume">Volume</option>
              <option value="marketCap">Market cap</option>
            </select>
            <button onClick={() => onSort(sort)} aria-label={`Sort ${direction === "asc" ? "ascending" : "descending"}`} className="h-10 w-10 shrink-0 rounded-lg border border-border md:hidden">
              <FontAwesomeIcon icon={direction === "asc" ? faArrowUpShortWide : faArrowDownWideShort} />
            </button>
            <input type="number" inputMode="numeric" min={0} value={minTvl || ""} placeholder="Min TVL $" aria-label="Minimum TVL in USD" onChange={(e) => reset(setMinTvl)(Math.max(0, Number(e.target.value)))} className="h-10 w-28 shrink-0 rounded-lg border border-border bg-card px-2 text-base text-text md:text-sm" />
            <button onClick={() => reset(setFeaturedOnly)(!featuredOnly)} aria-pressed={featuredOnly} aria-label="Featured only" className={`flex h-10 min-w-10 shrink-0 items-center justify-center gap-1 rounded-lg border md:px-3 ${featuredOnly ? "border-primary text-primary" : "border-border"}`}>
              <FontAwesomeIcon icon={faStar} />
              <span className="hidden md:inline">Featured</span>
            </button>
          </div>
        </div>

        {!market.data ? (
          market.isError ? <EmptyState message="Market data could not be loaded." /> : <TableSkeleton />
        ) : rows.length === 0 ? (
          <EmptyState message={featuredOnly && config.featuredTokens.length === 0 ? "No featured tokens yet. Add category IDs to featuredTokens in config.json." : "No tokens match these filters."} />
        ) : (
          <>
            <TokenTable {...list} sort={sort} direction={direction} onSort={onSort} />
            <TokenCards {...list} />
            <nav className="flex items-center justify-between text-sm">
              <button disabled={current === 1} onClick={() => setPage(current - 1)} className="h-10 rounded-lg border border-border px-4 disabled:opacity-40">Previous</button>
              <span className="text-textMuted">Page {current} of {pages} · {rows.length} tokens</span>
              <button disabled={current === pages} onClick={() => setPage(current + 1)} className="h-10 rounded-lg border border-border px-4 disabled:opacity-40">Next</button>
            </nav>
          </>
        )}
      </main>
    </>
  );
}
