import { formatAmount, formatPrice } from "../lib/format";
import { ChangeValue, Logo, Sparkline } from "./TokenBits";
import type { ListProps } from "./TokenTable";
import VerifiedBadge from "./VerifiedBadge";

/** Mobile layout: the whole row opens the token page, which holds copy and website actions. */
export default function TokenCards({ rows, firstRank, currency, timeframe, volumeLoading }: ListProps) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card md:hidden">
      {rows.map((r, i) => (
        <li key={r.token.id}>
          <a href={`/token?id=${r.token.id}`} target="_blank" rel="noopener" className="flex items-center gap-2 px-3 py-2.5 active:bg-background">
            <span className="w-5 shrink-0 text-xs text-textMuted">{firstRank + i}</span>
            <Logo token={r.token} size={36} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center text-sm font-semibold">
                <span className="truncate">{r.token.symbol ?? r.token.name ?? "?"}</span>
                <VerifiedBadge id={r.token.id} />
              </span>
              <span className="block truncate text-xs text-textMuted">{r.token.name ?? "Unnamed token"}</span>
              <span className="block truncate text-[11px] text-textMuted">
                TVL {formatAmount(r.tvl, currency)}, vol {r.volume === null && volumeLoading ? "…" : formatAmount(r.volume, currency)}
              </span>
            </span>
            <Sparkline token={r.token} timeframe={timeframe} change={r.change} small />
            <span className="w-24 shrink-0 text-right">
              <span className="block truncate text-sm font-semibold">{formatPrice(r.price, currency)}</span>
              <span className="text-xs">
                <ChangeValue value={r.change} />
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
