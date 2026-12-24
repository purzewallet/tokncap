import type { Currency, Timeframe } from "../types";
import { isCashAddress } from "./cashaddr";
import { categoryId, isObject } from "./validate";
import defaults from "../public/config.json";

export type AppConfig = typeof defaults & {
  defaultCurrency: Currency;
  defaultTimeframe: Timeframe;
};

const TIMEFRAMES = ["12h", "24h", "3d", "7d", "1y", "max"];
const HEX = /^#[0-9a-f]{6}$/i;

/** Merge user config over the defaults. Invalid values are reported and ignored. */
export function parseConfig(raw: unknown): { config: AppConfig; problems: string[] } {
  const problems: string[] = [];
  const config = structuredClone(defaults) as AppConfig;
  if (!isObject(raw)) return { config, problems: ["config is not a JSON object"] };
  const out = config as unknown as Record<string, unknown>;

  const rules: Record<string, (v: unknown) => boolean> = {
    logoUrl: (v) => typeof v === "string" && (/^\/(?!\/)/.test(v) || v.startsWith("https://")),
    appName: (v) => typeof v === "string" && v.trim() !== "",
    defaultTheme: (v) => v === "dark" || v === "light",
    defaultCurrency: (v) => v === "USD" || v === "BCH",
    refreshIntervalSeconds: (v) => typeof v === "number" && v >= 10,
    defaultSort: (v) => ["tvl", "price", "name", "change", "volume", "marketCap"].includes(v as string),
    defaultSortDirection: (v) => v === "asc" || v === "desc",
    defaultTimeframe: (v) => TIMEFRAMES.includes(v as string),
    timeframes: (v) => Array.isArray(v) && v.length > 0 && v.every((t) => TIMEFRAMES.includes(t)),
    showHiddenTokens: (v) => typeof v === "boolean",
    minTVL: (v) => typeof v === "number" && v >= 0,
    tokensPerPage: (v) => Number.isInteger(v) && (v as number) > 0,
    enableChart: (v) => typeof v === "boolean",
    enableSearch: (v) => typeof v === "boolean",
    demoMode: (v) => typeof v === "boolean",
    chartLibrary: (v) => v === "lightweight-charts",
    defaultExplorer: (v) => typeof v === "string",
    explorers: (v) =>
      Array.isArray(v) &&
      v.length > 0 &&
      v.every((e) => isObject(e) && typeof e.id === "string" && typeof e.name === "string" && typeof e.txUrl === "string" && e.txUrl.startsWith("https://") && e.txUrl.includes("{txid}")),
    repoUrl: (v) => typeof v === "string" && v.startsWith("https://"),
    donation: (v) => isObject(v) && isCashAddress(v.bchAddress) && isCashAddress(v.tokenAddress),
    ipfsGateway: (v) => typeof v === "string" && v.startsWith("https://"),
  };
  for (const [key, valid] of Object.entries(rules)) {
    if (raw[key] === undefined) continue;
    if (valid(raw[key])) out[key] = raw[key];
    else problems.push(`invalid "${key}", using default`);
  }

  for (const key of ["hiddenTokens", "featuredTokens"] as const) {
    const list = raw[key];
    if (list === undefined) continue;
    if (!Array.isArray(list)) {
      problems.push(`"${key}" must be an array, using default`);
      continue;
    }
    const ids = list.map(categoryId);
    if (ids.includes(null)) problems.push(`"${key}" contains an invalid category ID`);
    out[key] = ids.filter((id): id is string => id !== null);
  }

  const colors = isObject(raw.colors) ? raw.colors : {};
  for (const theme of ["dark", "light"] as const) {
    const given = colors[theme];
    if (!isObject(given)) continue;
    for (const [name, value] of Object.entries(given)) {
      if (name in config.colors[theme] && typeof value === "string" && HEX.test(value)) {
        (config.colors[theme] as Record<string, string>)[name] = value;
      } else problems.push(`invalid color colors.${theme}.${name}`);
    }
  }
  return { config, problems };
}
