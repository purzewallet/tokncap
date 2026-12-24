"use client";

import { faMagnifyingGlass, faRotate } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";
import type { Currency } from "../types";
import { useConfig } from "./Providers";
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
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 p-4">
        <h1 className="flex items-center gap-2 text-xl font-bold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={config.logoUrl} alt="" width={36} height={36} className="h-9 w-9" />
          {config.appName}
        </h1>
        {config.enableSearch && (
          <label className="order-last flex w-full items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 md:order-none md:w-80">
            <FontAwesomeIcon icon={faMagnifyingGlass} className="text-textMuted" />
            <input
              value={props.query}
              onChange={(e) => props.onQuery(e.target.value)}
              placeholder="Name, symbol or category ID"
              className="w-full bg-transparent text-sm outline-none"
            />
          </label>
        )}
        <div className="ml-auto flex items-center gap-2">
          <select
            value={props.currency}
            onChange={(e) => props.onCurrency(e.target.value as Currency)}
            aria-label="Currency"
            className="rounded-lg border border-border bg-card p-1.5 text-sm"
          >
            <option>USD</option>
            <option>BCH</option>
          </select>
          <button onClick={props.onRefresh} aria-label="Refresh" className="rounded-lg border border-border p-2">
            <FontAwesomeIcon icon={faRotate} fixedWidth spin={props.refreshing} />
          </button>
          <ThemeToggle />
        </div>
        <p className="w-full text-right text-xs text-textMuted">
          <span className={`mr-1 inline-block h-2 w-2 rounded-full ${props.stale ? "bg-down" : "bg-up"}`} />
          {props.updatedAt ? `${props.stale ? "Stale, last updated" : "Updated"} ${new Date(props.updatedAt).toLocaleTimeString()}` : "No data yet"}
          {left !== null && ` · refresh in ${left}s`}
        </p>
      </div>
    </header>
  );
}
