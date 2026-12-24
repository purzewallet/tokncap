"use client";

import { faArrowRightArrowLeft, faArrowUpRightFromSquare, faChevronLeft, faChevronRight, faCircleNodes, faClock, faDroplet, faReceipt, faShuffle } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { fetchTransactions } from "../lib/api/transactions";
import { shortId } from "../lib/format";
import { useConfig } from "./Providers";

const KIND = {
  trade: ["Trade", faArrowRightArrowLeft, "text-primary"],
  arb: ["Arbitrage", faShuffle, "text-accent"],
  liquidity_change: ["Liquidity added", faDroplet, "text-up"],
  other: ["Other", faCircleNodes, "text-textMuted"],
} as const;
const EXPLORER_KEY = "tokncap-explorer";

export default function Transactions({ id }: { id: string }) {
  const { config } = useConfig();
  const [chosen, setChosen] = useState(() => {
    try {
      return localStorage.getItem(EXPLORER_KEY) ?? config.defaultExplorer;
    } catch {
      return config.defaultExplorer;
    }
  });
  const explorer = config.explorers.find((e) => e.id === chosen) ?? config.explorers.find((e) => e.id === config.defaultExplorer) ?? config.explorers[0];
  const choose = (value: string) => {
    setChosen(value);
    try {
      localStorage.setItem(EXPLORER_KEY, value);
    } catch {}
  };
  const [page, setPage] = useState(0);
  const [tradesOnly, setTradesOnly] = useState(false);
  const q = useQuery({ queryKey: ["tx", id, page], queryFn: () => fetchTransactions(id, page), refetchInterval: page === 0 ? 30_000 : false });
  const rows = (q.data?.rows ?? []).filter((t) => !tradesOnly || t.kind === "trade");
  const button = "h-10 rounded-lg border border-border px-4 disabled:opacity-40";

  return (
    <section className="space-y-1.5 text-sm">
      <div className="flex items-center gap-2">
        <h2 className="mr-auto font-bold"><FontAwesomeIcon icon={faReceipt} className="mr-1.5 text-primary" />Transactions</h2>
        <label className="flex items-center gap-1 text-xs text-textMuted">
          <input type="checkbox" checked={tradesOnly} onChange={(e) => setTradesOnly(e.target.checked)} /> Trades only
        </label>
        <select value={explorer.id} onChange={(e) => choose(e.target.value)} aria-label="Block explorer" className="h-8 rounded-lg border border-border bg-card px-1 text-xs">
          {config.explorers.map((e) => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </select>
      </div>
      {q.isError && <p role="alert" className="text-down">{(q.error as Error).message}</p>}
      <ul className="rounded-xl border border-border bg-card">
        {rows.map((t) => (
          <li key={t.txid} className="flex items-center justify-between gap-2 border-b border-border px-2 py-1 last:border-0">
            <span className="flex items-center gap-2">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-background ${KIND[t.kind][2]}`}>
                <FontAwesomeIcon icon={KIND[t.kind][1]} />
              </span>
              <span>
                <span className="block text-xs font-semibold">{KIND[t.kind][0]}</span>
                <span className="block text-[11px] text-textMuted">
                  <FontAwesomeIcon icon={faClock} className="mr-1" />
                  {t.time === null ? "Time unknown" : new Date(t.time * 1000).toLocaleString()}
                  {!t.confirmed && ", unconfirmed"}
                </span>
              </span>
            </span>
            <a href={explorer.txUrl.replace("{txid}", t.txid)} target="_blank" rel="noopener noreferrer" className="shrink-0 whitespace-nowrap py-3 pl-2 text-xs text-primary">
              {shortId(t.txid)} <FontAwesomeIcon icon={faArrowUpRightFromSquare} />
            </a>
          </li>
        ))}
        {rows.length === 0 && <li className="p-4 text-center text-textMuted">{q.isLoading ? "Loading…" : "No transactions on this page."}</li>}
      </ul>
      <div className="flex items-center justify-between">
        <button className={button} disabled={page === 0} onClick={() => setPage(page - 1)}><FontAwesomeIcon icon={faChevronLeft} className="mr-1" />Newer</button>
        <span className="text-textMuted">Page {page + 1}</span>
        <button className={button} disabled={!q.data?.more} onClick={() => setPage(page + 1)}>Older<FontAwesomeIcon icon={faChevronRight} className="ml-1" /></button>
      </div>
    </section>
  );
}
