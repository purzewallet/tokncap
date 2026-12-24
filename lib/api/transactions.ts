import { categoryId, isObject, positive } from "../validate";
import { INDEXER } from "./cauldron";
import { getJson, SourceError, type HttpOptions } from "./http";

export const TX_PAGE = 25;
const KINDS = ["trade", "arb", "liquidity_change", "other"] as const;

export interface Tx {
  txid: string;
  time: number | null; // estimate from block time, unix seconds
  confirmed: boolean;
  kind: (typeof KINDS)[number];
}

export function parseTransactions(body: unknown): Tx[] {
  if (!Array.isArray(body)) throw new SourceError("Cauldron", "transaction list is not an array");
  return body.flatMap((r) => {
    const txid = isObject(r) ? categoryId(r.txid) : null; // same 64-hex format
    if (!isObject(r) || !txid) return [];
    const kind = KINDS.find((k) => k === r.kind) ?? "other";
    return [{ txid, kind, time: positive(r.timestamp_guess), confirmed: Boolean(r.blockhash) }];
  });
}

export async function fetchTransactions(id: string, page: number, opts?: HttpOptions) {
  const url = `${INDEXER}/cauldron/tx/latest?token=${id}&limit=${TX_PAGE}&offset=${page * TX_PAGE}`;
  const body = await getJson("Cauldron", url, opts);
  const rows = parseTransactions(body);
  return { rows, more: (body as unknown[]).length === TX_PAGE };
}
