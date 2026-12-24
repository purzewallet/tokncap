import type { Token } from "../types";
import { Actions } from "./TokenBits";
import VerifiedBadge from "./VerifiedBadge";

/** Everything here except the category ID is written by the token's creator (BCMR). */
export default function TokenInfo({ token }: { token: Token }) {
  const row = "grid grid-cols-[5rem_1fr] gap-2";
  return (
    <section className="space-y-2 rounded-xl border border-border bg-card p-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold">Token info</h2>
        <Actions token={token} />
      </div>
      <dl className="space-y-1.5">
        <div className={row}><dt className="text-textMuted">Name</dt><dd className="break-words">{token.name ?? "N/A"}</dd></div>
        <div className={row}><dt className="text-textMuted">Symbol</dt><dd className="break-words">{token.symbol ?? "N/A"}</dd></div>
        <div className={row}>
          <dt className="text-textMuted">Category ID</dt>
          <dd className="break-all"><code>{token.id}</code><VerifiedBadge id={token.id} /></dd>
        </div>
        {token.description && (
          <div className={row}><dt className="text-textMuted">About</dt><dd className="whitespace-pre-line break-words">{token.description}</dd></div>
        )}
        {token.links.map((l) => (
          <div key={l.label} className={row}>
            <dt className="truncate capitalize text-textMuted">{l.label}</dt>
            <dd className="min-w-0">
              <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-primary underline">{l.url}</a>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
