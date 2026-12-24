import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { update } from "../scripts/update-verified-tokens.mjs";
import { parseVerified } from "../lib/verified";
import { filterByVerification, type Row } from "../lib/view";

const PUSD = "2469acc5afa4b10cb5b5c04afb89c3a3ffd61c5da9c01e26d00951cae2a02544";
const BAD = "5e20142791dd2956b8242ca6ef2c7e360561576f97b3ae76b725eafcd081ec9c";
const record = (id: string, symbol: string) => ({ token_id: id, display_symbol: symbol, display_name: symbol });
const original = JSON.stringify({ tokens: [{ id: PUSD, symbol: "PUSD", name: "ParyonUSD" }] });

function setup(bcmr: unknown, list: unknown = [record(PUSD, "OTHER"), record(BAD, "BAD")], status = 200) {
  const path = join(mkdtempSync(join(tmpdir(), "v-")), "list.json");
  writeFileSync(path, original);
  const calls: string[] = [];
  const fetchImpl = (async (url: string) => {
    calls.push(url);
    const isBcmr = url.endsWith("/bcmr/tokens");
    return new Response(JSON.stringify(isBcmr ? bcmr : list), { status: isBcmr ? status : 200 });
  }) as typeof fetch;
  return { path, calls, run: () => update({ file: pathToFileURL(path), fetchImpl }) };
}

test("absent from the BCMR list is verified, present is not", async () => {
  const t = setup([BAD.toUpperCase()]);
  const r = await t.run();
  const json = JSON.parse(readFileSync(t.path, "utf8"));
  assert.deepEqual(json.tokens, [{ id: PUSD, symbol: "PUSD", name: "ParyonUSD" }]);
  assert.ok(json.generatedAt && json.source);
  assert.equal(r.unverified, 1);
  assert.equal(t.calls.filter((u) => u.endsWith("/bcmr/tokens")).length, 1);
});

test("any bad response leaves the file untouched", async () => {
  for (const t of [setup([]), setup({}), setup(["abc"]), setup([BAD], [], 200), setup([BAD], {}), setup([BAD], [], 500)]) {
    await assert.rejects(t.run());
    assert.equal(readFileSync(t.path, "utf8"), original);
  }
});

test("verification filter", () => {
  const rows = [PUSD, BAD].map((id) => ({ token: { id } })) as Row[];
  const verified = parseVerified(JSON.parse(original)).tokens;
  assert.deepEqual(filterByVerification(rows, "verified", verified).map((r) => r.token.id), [PUSD]);
  assert.deepEqual(filterByVerification(rows, "unverified", verified).map((r) => r.token.id), [BAD]);
  assert.equal(filterByVerification(rows, "all", verified).length, 2);
});
