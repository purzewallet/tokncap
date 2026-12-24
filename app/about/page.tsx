"use client";

import { faArrowLeft, faChartLine, faCircleCheck, faCode, faCoins, faMagnifyingGlass, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";
import { faGithub } from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import config from "../../public/config.json";

const FEATURES = [
  [faCoins, "Live prices", "USD or BCH, with TVL and volume"],
  [faMagnifyingGlass, "Find fast", "Name, symbol or category ID"],
  [faChartLine, "Charts", "Candles, SMA, EMA and RSI"],
  [faCode, "Embed", "A price card for your site"],
] as const;

const SOURCES = [
  ["Market data", "Riften Labs Cauldron indexer"],
  ["BCH/USD", "Delphi oracle"],
  ["Token details", "BCMR, written by token creators"],
];

export default function About() {
  const card = "rounded-2xl border border-border bg-card p-3";
  return (
    <main className="mx-auto max-w-2xl space-y-3 p-3 md:p-4">
      <a href="/" className="inline-block py-1 text-sm text-primary">
        <FontAwesomeIcon icon={faArrowLeft} className="mr-2" />Tokens
      </a>

      <header className="rounded-2xl bg-gradient-to-br from-secondary to-primary p-5 text-center text-[#fff]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={config.logoUrl} alt="" width={64} height={64} className="mx-auto mb-2 rounded-full ring-4 ring-[rgba(255,255,255,0.3)]" />
        <h1 className="text-2xl font-bold">{config.appName}</h1>
        <p className="mt-1 text-sm">Bitcoin Cash CashTokens on Cauldron, at a glance. No account needed.</p>
      </header>

      <div className="grid grid-cols-2 gap-2">
        {FEATURES.map(([icon, title, text]) => (
          <div key={title} className={card}>
            <FontAwesomeIcon icon={icon} className="mb-2 text-2xl text-primary" />
            <h2 className="text-sm font-bold">{title}</h2>
            <p className="text-xs text-textMuted">{text}</p>
          </div>
        ))}
      </div>

      <section className={`${card} space-y-3`}>
        <h2 className="text-sm font-bold">What the badges mean</h2>
        <p className="flex items-start gap-3 text-sm">
          <FontAwesomeIcon icon={faCircleCheck} className="mt-0.5 w-5 text-lg text-primary" />
          <span><b>Verified.</b> Not in Cauldron’s BCMR-only list when our list was last built.</span>
        </p>
        <p className="flex items-start gap-3 text-sm">
          <FontAwesomeIcon icon={faTriangleExclamation} className="mt-0.5 w-5 text-lg text-[#f97316]" />
          <span><b>Unverified.</b> Not on our list. Check the category ID before trading.</span>
        </p>
        <p className="text-xs text-textMuted">A check is not an endorsement. Names and symbols can be copied.</p>
      </section>

      <section className={card}>
        <h2 className="mb-1 text-sm font-bold">Where the data comes from</h2>
        <dl className="divide-y divide-border text-xs">
          {SOURCES.map(([what, from]) => (
            <div key={what} className="flex justify-between gap-3 py-2">
              <dt className="text-textMuted">{what}</dt>
              <dd className="text-right font-semibold">{from}</dd>
            </div>
          ))}
        </dl>
      </section>

      <a href="/" className="block rounded-xl bg-primary p-3 text-center text-sm font-bold text-[#fff]">Explore tokens</a>
      <a href={config.repoUrl} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-border p-3 text-center text-sm">
        <FontAwesomeIcon icon={faGithub} className="mr-2" />Source code
      </a>
      <p className="text-center text-xs text-textMuted">Only Cauldron pools are counted. Data can be delayed. Not financial advice.</p>
    </main>
  );
}
