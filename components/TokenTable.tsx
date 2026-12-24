import { faArrowDown, faArrowUp } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { formatAmount, formatPrice, NA } from "../lib/format";
import type { Row, SortDirection, SortKey } from "../lib/view";
import type { Currency, Timeframe } from "../types";
import { Actions, ChangeValue, Sparkline, TokenName } from "./TokenBits";

export interface ListProps {
  rows: Row[];
  firstRank: number;
  currency: Currency;
  timeframe: Timeframe;
  volumeLoading: boolean;
}

export default function TokenTable({
  rows,
  firstRank,
  currency,
  timeframe,
  volumeLoading,
  sort,
  direction,
  onSort,
}: ListProps & { sort: SortKey; direction: SortDirection; onSort: (k: SortKey) => void }) {
  const head = (key: SortKey, label: string, align = "text-right") => (
    <th className={`p-3 ${align}`} aria-sort={sort === key ? (direction === "asc" ? "ascending" : "descending") : "none"}>
      <button onClick={() => onSort(key)} className="inline-flex items-center gap-1 whitespace-nowrap">
        {label}
        {sort === key && (direction === "asc" ? <FontAwesomeIcon icon={faArrowUp} /> : <FontAwesomeIcon icon={faArrowDown} />)}
      </button>
    </th>
  );
  const other: Currency = currency === "USD" ? "BCH" : "USD";

  return (
    <div className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
      <table className="w-full text-sm">
        <thead className="border-b border-border text-textMuted">
          <tr>
            <th className="p-3 text-left">#</th>
            {head("name", "Token", "text-left")}
            {head("price", "Price")}
            {head("change", `${timeframe} change`)}
            {head("tvl", "TVL")}
            {head("volume", "24h volume")}
            {head("marketCap", "Market cap")}
            <th className="p-3 text-center">{timeframe} chart</th>
            <th className="p-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.token.id} className="border-b border-border last:border-0">
              <td className="p-3 text-textMuted">{firstRank + i}</td>
              <td className="p-3"><TokenName token={r.token} /></td>
              <td className="p-3 text-right" title="Cauldron; USD uses the Delphi oracle rate">
                <span className="block">{formatPrice(r.price, currency)}</span>
                <span className="block text-xs text-textMuted">
                  {formatPrice(other === "USD" ? r.token.priceUsd : r.token.priceBch, other)}
                </span>
              </td>
              <td className="p-3 text-right"><ChangeValue value={r.change} /></td>
              <td className="p-3 text-right" title="Both sides of Cauldron pools only">{formatAmount(r.tvl, currency)}</td>
              <td className="p-3 text-right" title="Cauldron, last 24 hours">
                {r.volume === null && volumeLoading ? "…" : formatAmount(r.volume, currency)}
              </td>
              <td className="p-3 text-right text-textMuted" title="No verified circulating supply">
                {r.marketCap === null ? NA : formatAmount(r.marketCap, currency)}
              </td>
              <td className="p-3 text-center"><Sparkline token={r.token} timeframe={timeframe} change={r.change} /></td>
              <td className="p-3 text-right"><Actions token={r.token} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
