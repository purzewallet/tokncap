import test from "node:test";
import assert from "node:assert/strict";
import { iconSources } from "../lib/ipfs";

const GW = "https://ipfs.filebase.io/ipfs/";
const CID = "bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi";

test("IPFS icons go to the configured gateway first", () => {
  for (const url of [`https://ipfs.io/ipfs/${CID}/a.png`, `https://${CID}.ipfs.dweb.link/a.png`]) {
    assert.equal(iconSources(url, GW)[0], `${GW}${CID}/a.png`);
  }
});

test("normal web icons are unchanged", () => {
  assert.deepEqual(iconSources("https://example.com/a.svg", GW), ["https://example.com/a.svg"]);
  assert.deepEqual(iconSources(null, GW), []);
});
