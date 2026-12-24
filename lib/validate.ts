const CATEGORY = /^[0-9a-f]{64}$/;

export function categoryId(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const id = v.trim().toLowerCase();
  return CATEGORY.test(id) ? id : null;
}

export const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Finite number from a number or numeric string, otherwise null. */
export function num(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function nonNegative(v: unknown): number | null {
  const n = num(v);
  return n !== null && n >= 0 ? n : null;
}

export function positive(v: unknown): number | null {
  const n = num(v);
  return n !== null && n > 0 ? n : null;
}

export function text(v: unknown, max = 80): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s ? s.slice(0, max) : null;
}

export function decimals(v: unknown): number | null {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 18 ? v : null;
}

/** Only https links are allowed; ipfs:// is rewritten to the configured gateway. */
export function safeUrl(v: unknown, ipfsGateway: string): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (s.startsWith("ipfs://")) {
    const path = s.slice(7).replace(/^ipfs\//, "");
    return path ? ipfsGateway.replace(/\/?$/, "/") + path : null;
  }
  try {
    const url = new URL(s);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}
