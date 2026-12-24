// npm run update:verified
// Rebuilds public/verified-tokens.json: a token is verified when its category ID
// is NOT in Cauldron's BCMR-only list. Any failure leaves the file untouched.
import { readFile, rename, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { register as registerCjs } from "tsx/cjs/api";
import { register as registerEsm } from "tsx/esm/api";

const SOURCE = "https://indexer.riften.net/bcmr/tokens";
const FILE = new URL("../public/verified-tokens.json", import.meta.url);

export async function update({ file = FILE, fetchImpl = fetch } = {}) {
  registerEsm();
  registerCjs(); // together they let plain Node import the app's TypeScript modules
  const load = (path) => import(path);
  const { fetchTokenList } = await load("../lib/api/cauldron.ts");
  const { buildTokens } = await load("../lib/api/merge.ts");
  const { getJson } = await load("../lib/api/http.ts");
  const { categoryId } = await load("../lib/validate.ts");
  const { parseVerified } = await load("../lib/verified.ts");

  const current = parseVerified(JSON.parse(await readFile(file, "utf8")));
  if (current.problems.length) throw new Error(`existing list: ${current.problems.join("; ")}`);

  // retries: 0 means the BCMR list is requested exactly once.
  const body = await getJson("BCMR list", SOURCE, { fetchImpl, retries: 0, timeoutMs: 30_000 });
  if (!Array.isArray(body) || body.length === 0) throw new Error("BCMR list is empty or not an array");
  const ids = body.map(categoryId);
  if (ids.includes(null)) throw new Error("BCMR list contains an invalid category ID");
  const bcmrOnly = new Set(ids);

  const { tokens: listed } = buildTokens(await fetchTokenList({ fetchImpl }), "https://ipfs.filebase.io/ipfs/", null);
  if (listed.length === 0) throw new Error("Cauldron token list is empty");

  // Existing entries come first, so their symbol and name are kept.
  const all = new Map(current.tokens);
  let unnamed = 0;
  for (const { id, symbol, name } of listed) {
    if (all.has(id)) continue;
    if (symbol && name) all.set(id, { id, symbol, name });
    else if (!bcmrOnly.has(id)) unnamed++;
  }
  const tokens = [...all.values()].filter((t) => !bcmrOnly.has(t.id));
  if (tokens.length === 0) throw new Error("no verified tokens found, refusing to write an empty list");

  const json = { generatedAt: new Date().toISOString(), source: SOURCE, tokens };
  const temp = new URL(`${file.href}.tmp`);
  await writeFile(temp, JSON.stringify(json, null, 2) + "\n");
  await rename(temp, file);

  return {
    listed: listed.length,
    verified: tokens.length,
    unverified: listed.filter((t) => bcmrOnly.has(t.id)).length,
    unnamed,
    removed: [...current.tokens.values()].filter((t) => bcmrOnly.has(t.id)).map((t) => t.symbol),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  update().then(
    (r) => {
      console.log(`Listed: ${r.listed}\nVerified (written): ${r.verified}\nUnverified: ${r.unverified}`);
      if (r.unnamed) console.log(`Skipped, no name or symbol: ${r.unnamed} (they will show as unverified)`);
      if (r.removed.length) console.log(`Removed from the old list: ${r.removed.join(", ")}`);
    },
    (err) => {
      console.error(`Not updated: ${err.message}`);
      process.exitCode = 1;
    },
  );
}
