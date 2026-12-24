"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Copy, ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { fetchCandles } from "../lib/api/cauldron";
import { formatPercent, shortId } from "../lib/format";
import type { Timeframe, Token } from "../types";

export function Logo({ token }: { token: Token }) {
  const [broken, setBroken] = useState(false);
  if (token.iconUrl && !broken) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={token.iconUrl} alt="" width={32} height={32} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-8 w-8 shrink-0 rounded-full object-cover" />;
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-background">
      {(token.symbol ?? token.id).slice(0, 2).toUpperCase()}
    </span>
  );
}

export function TokenName({ token }: { token: Token }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Logo token={token} />
      <span className="min-w-0 text-left">
        <span className="block max-w-[12rem] truncate font-semibold" title="Metadata: BCMR registry via Cauldron indexer">
          {token.name ?? "Unnamed token"}
        </span>
        <span className="block text-xs text-textMuted" title={token.id}>
          {token.symbol ?? "?"} · {shortId(token.id)}
        </span>
      </span>
    </span>
  );
}

export function ChangeValue({ value }: { value: number | null }) {
  const color = value === null || value === 0 ? "text-textMuted" : value > 0 ? "text-up" : "text-down";
  return (
    <span className={color} title={value === null ? "No price or exchange rate for the start of this period" : "Cauldron"}>
      {formatPercent(value)}
    </span>
  );
}

export function Actions({ token }: { token: Token }) {
  const [copied, setCopied] = useState(false);
  const copy = () =>
    navigator.clipboard.writeText(token.id).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }, () => window.prompt("Category ID", token.id));
  return (
    <span className="inline-flex gap-1">
      <button onClick={copy} aria-label="Copy category ID" title="Copy category ID" className="rounded-md border border-border p-1.5">
        {copied ? <Check size={14} /> : <Copy size={14} />}
      </button>
      {token.websiteUrl && (
        <a href={token.websiteUrl} target="_blank" rel="noopener noreferrer nofollow" aria-label="Token website" title={token.websiteUrl} className="rounded-md border border-border p-1.5">
          <ExternalLink size={14} />
        </a>
      )}
    </span>
  );
}

// At most 6 sparkline requests run at once.
let active = 0;
const waiting: (() => void)[] = [];
async function limited<T>(task: () => Promise<T>): Promise<T> {
  if (active >= 6) await new Promise<void>((resolve) => waiting.push(resolve));
  else active++;
  try {
    return await task();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else active--;
  }
}

/** 7d uses the list's series; other timeframes load candles when scrolled into view. */
export function Sparkline({ token, timeframe, change }: { token: Token; timeframe: Timeframe; change: number | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const query = useQuery({
    queryKey: ["spark", token.id, timeframe],
    queryFn: () => limited(async () => (await fetchCandles(token, timeframe)).map((c) => c.close)),
    enabled: visible && timeframe !== "7d",
    staleTime: 300_000,
  });
  const points = timeframe === "7d" ? token.sparkline7d : query.data;

  let content = <span className="text-xs text-textMuted">{query.isFetching ? "…" : NO_DATA}</span>;
  if (points && points.length > 1) {
    const min = Math.min(...points);
    const span = Math.max(...points) - min;
    const path = points
      .map((v, i) => `${(i / (points.length - 1)) * 100},${span ? 28 - ((v - min) / span) * 26 : 15}`)
      .join(" ");
    content = (
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={`h-8 w-24 ${!change ? "text-textMuted" : change > 0 ? "text-up" : "text-down"}`} role="img" aria-label={`${timeframe} price trend in BCH`}>
        <polyline points={path} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
    );
  }
  return (
    <span ref={ref} className="inline-flex h-8 w-24 items-center justify-center" title="Price in BCH, from Cauldron">
      {content}
    </span>
  );
}
const NO_DATA = "No data";
