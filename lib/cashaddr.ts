const CHARS = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
const GEN = [0x98f2bc8e61n, 0x79b76d99e2n, 0xf33e5fb3c4n, 0xae2eabe2a8n, 0x1e4f43e470n];

/** True for a mainnet "bitcoincash:" address with a correct checksum. */
export function isCashAddress(v: unknown): v is string {
  if (typeof v !== "string" || !v.startsWith("bitcoincash:")) return false;
  const data = [...v.slice(12)].map((c) => CHARS.indexOf(c));
  if (data.length < 42 || data.includes(-1)) return false;
  let chk = 1n;
  for (const d of [..."bitcoincash"].map((c) => c.charCodeAt(0) & 31).concat(0, data)) {
    const top = chk >> 35n;
    chk = ((chk & 0x07ffffffffn) << 5n) ^ BigInt(d);
    GEN.forEach((g, i) => {
      if ((top >> BigInt(i)) & 1n) chk ^= g;
    });
  }
  return chk === 1n;
}
