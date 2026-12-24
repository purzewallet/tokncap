// npm run candidates            -> candidates.json: every listed token, largest TVL first
// npm run verify -- <id> [...]  -> adds those tokens to public/verified-tokens.json
import { readFileSync, writeFileSync } from "node:fs";
import { fetchTokenList, parseToken } from "../lib/api/cauldron";
import { categoryId, isObject } from "../lib/validate";
import { parseVerified } from "../lib/verified";

const FILE = "public/verified-tokens.json";

async function main() {
  const raw = await fetchTokenList();
  const all = raw.flatMap((r) => {
    const t = parseToken(r, "https://ipfs.filebase.io/ipfs/", null);
    if (!t) return [];
    // Shows any verification or rating fields the indexer may send.
    const flags = Object.fromEntries(Object.entries(isObject(r) ? r : {}).filter(([k]) => /verif|claim|score|rating/i.test(k)));
    return [{ id: t.id, symbol: t.symbol, name: t.name, tvlBch: t.tvlBch, website: t.websiteUrl, ...flags }];
  });

  const ids = process.argv.slice(2);
  if (ids.length === 0) {
    writeFileSync("candidates.json", JSON.stringify(all, null, 2) + "\n");
    console.log(`candidates.json: ${all.length} tokens. These are NOT verified.`);
    return;
  }
  const { tokens, problems } = parseVerified(JSON.parse(readFileSync(FILE, "utf8")));
  if (problems.length) throw new Error(problems.join("; "));
  for (const given of ids) {
    const found = all.find((t) => t.id === categoryId(given));
    if (!found?.symbol || !found.name) {
      console.log(`Skipped ${given}: not listed, or has no name or symbol`);
      process.exitCode = 1;
      continue;
    }
    tokens.set(found.id, { id: found.id, symbol: found.symbol, name: found.name });
    console.log(`Added ${found.symbol} (${found.name})`);
  }
  writeFileSync(FILE, JSON.stringify({ ...JSON.parse(readFileSync(FILE, "utf8")), tokens: [...tokens.values()] }, null, 2) + "\n");
}

main().catch((err: Error) => {
  console.error(err.message);
  process.exitCode = 1;
});
