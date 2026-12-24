/** Used only if the configured gateway fails to serve a file. */
const FALLBACKS = ["https://ipfs.io/ipfs/", "https://dweb.link/ipfs/"];
const CID = /^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{50,})$/;

/** "CID/path" from a path-style or subdomain-style gateway URL, otherwise null. */
export function ipfsPath(url: string): string | null {
  try {
    const u = new URL(url);
    const path = /^\/ipfs\/(.+)$/.exec(u.pathname)?.[1];
    if (path && CID.test(path.split("/")[0])) return path + u.search;
    const sub = /^([a-z0-9]+)\.ipfs\./i.exec(u.hostname)?.[1];
    if (sub && CID.test(sub)) return sub + (u.pathname === "/" ? "" : u.pathname) + u.search;
  } catch {}
  return null;
}

/** Image URLs to try in order. Non-IPFS URLs are used as they are. */
export function iconSources(url: string | null, gateway: string): string[] {
  if (!url) return [];
  const path = ipfsPath(url);
  if (!path) return [url];
  const urls = [gateway, ...FALLBACKS].map((g) => g.replace(/\/?$/, "/") + path);
  return [...new Set([...urls, url])];
}
