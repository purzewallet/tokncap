import { categoryId, isObject, text } from "./validate";

export interface VerifiedToken {
  id: string;
  symbol: string;
  name: string;
}

/** Problems are listed so that a bad pull request fails the tests. */
export function parseVerified(body: unknown) {
  const tokens = new Map<string, VerifiedToken>();
  const problems: string[] = [];
  const list = isObject(body) && Array.isArray(body.tokens) ? body.tokens : null;
  if (!list) return { tokens, generatedAt: null, problems: ['expected { "tokens": [] }'] };
  list.forEach((t, i) => {
    const id = isObject(t) ? categoryId(t.id) : null;
    const symbol = isObject(t) ? text(t.symbol, 20) : null;
    const name = isObject(t) ? text(t.name) : null;
    if (!id || !symbol || !name) problems.push(`entry ${i + 1}: needs a 64-character id, a symbol and a name`);
    else if (tokens.has(id)) problems.push(`entry ${i + 1}: duplicate id ${id}`);
    else tokens.set(id, { id, symbol, name });
  });
  const generatedAt = isObject(body) ? text(body.generatedAt) : null;
  return { tokens, generatedAt, problems };
}
