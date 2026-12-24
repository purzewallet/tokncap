"use client";

import { faMagnifyingGlass, faRotate } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";
import type { Currency } from "../types";
import { useConfig } from "./Providers";
import Donate from "./Donate";
import RepoLink from "./RepoLink";
import ThemeToggle from "./ThemeToggle";

export default function Header(props: {
  query: string;
  onQuery: (q: string) => void;
  currency: Currency;
  onCurrency: (c: Currency) => void;
  onRefresh: () => void;
  refreshing: boolean;
  updatedAt: number | null;
  nextAt: number | null;
  stale: boolean;
}) {
  const { config } = useConfig();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = props.nextAt === null ? null : Math.max(0, Math.ceil((props.nextAt - now) / 1000));

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface md:static">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 md:p-4">
        <h1 className="flex items-center gap-2 text-lg font-bold md:text-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={config.logoUrl} alt="" width={32} height={32} className="h-8 w-8 md:h-9 md:w-9" />
          {config.appName}
        </h1>
        {config.enableSearch && (
          <label className="order-last flex h-10 w-full items-center gap-2 rounded-lg border border-border bg-card px-3 md:order-none md:w-80">
            <FontAwesomeIcon icon={faMagnifyingGlass} className="text-textMuted" />
            <input
              value={props.query}
              onChange={(e) => props.onQuery(e.target.value)}
              placeholder="Name, symbol or category ID"
              className="w-full bg-transparent text-base outline-none md:text-sm"
            />
          </label>
        )}
        <div className="ml-auto flex items-center gap-2">
          <select
            value={props.currency}
            onChange={(e) => props.onCurrency(e.target.value as Currency)}
            aria-label="Currency"
            className="h-10 rounded-lg border border-border bg-card px-2 text-sm"
          >
            <option>USD</option>
            <option>BCH</option>
          </select>
          <button onClick={props.onRefresh} aria-label="Refresh" className="h-10 w-10 rounded-lg border border-border">
            <FontAwesomeIcon icon={faRotate} fixedWidth spin={props.refreshing} />
          </button>
          <ThemeToggle />
          <Donate />
        </div>
        <div className="order-last flex w-full items-center justify-between gap-2 text-[11px] text-textMuted">
          <span className="flex items-center gap-3">
            <RepoLink label="GitHub" className="flex items-center py-1" />
            <a href="/about" className="py-1 underline">About</a>
          </span>
          <p>
          <span className={`mr-1 inline-block h-2 w-2 rounded-full ${props.stale ? "bg-down" : "bg-up"}`} />
          {props.updatedAt ? `${props.stale ? "Stale, last updated" : "Updated"} ${new Date(props.updatedAt).toLocaleTimeString()}` : "No data yet"}
          {left !== null && ` · refresh in ${left}s`}
          </p>
        </div>
      </div>
    </header>
  );
}
