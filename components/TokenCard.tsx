import { formatAmount, formatPrice } from "../lib/format";
import { Actions, ChangeValue, Sparkline, TokenName } from "./TokenBits";
import type { ListProps } from "./TokenTable";

/** Mobile layout. */
export default function TokenCards({ rows, firstRank, currency, timeframe, volumeLoading }: ListProps) {
  return (
    <ul className="space-y-2 md:hidden">
      {rows.map((r, i) => (
        <li key={r.token.id} className="rounded-xl border border-border bg-card p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="text-xs text-textMuted">{firstRank + i}</span>
              <TokenName token={r.token} />
            </div>
            <div className="shrink-0 text-right">
              <span className="block font-semibold">{formatPrice(r.price, currency)}</span>
              <ChangeValue value={r.change} />
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs">
            <span className="text-textMuted">
              TVL <span className="text-text">{formatAmount(r.tvl, currency)}</span>
              <br />
              Vol <span className="text-text">{r.volume === null && volumeLoading ? "…" : formatAmount(r.volume, currency)}</span>
            </span>
            <Sparkline token={r.token} timeframe={timeframe} change={r.change} />
            <Actions token={r.token} />
          </div>
        </li>
      ))}
    </ul>
  );
}
