# ToknCap (Phase 3: dashboard)

The token page and charts come in Phase 4. Full documentation comes in Phase 5.

## Test in GitHub Codespaces
    unzip -o tokncap-phase3.zip && cd tokncap
    npm install
    npm run typecheck
    npm test                                 # offline, fixtures from real responses
    npm run check:live | tee live-check.txt  # real APIs, takes a few minutes

Run the dashboard: `npm run dev`, then open port 3000. Production: `npm run build && npm start`.

## Layout
- `lib/api/`      Cauldron, BCH/USD and Guanaco clients, token merge
- `lib/stats.ts`  per-token volume and price change (12h, 3d, 1y, Max)
- `app/api/stats` cached route (5 minutes)
- `lib/config.ts` config validation; settings in `public/config.json`

## Token pages and embeds
- `/token?id=<category>`: shareable detail page. Optional: `currency=BCH`, `tf=7d`, `theme=light`.
- `/embed?id=<category>`: compact card for an iframe, same options.

## Config notes
- `explorers` lists block explorers (`{txid}` in `txUrl` is replaced); `defaultExplorer` picks one by `id`.
- `hiddenTokens` hides category IDs; delete an ID to show it again.
- `ipfsGateway` is used for `ipfs://` token logos.
- `logoUrl` sets the header logo. The browser tab icon is `app/icon.svg`.

## Known limits
- Supply and market cap are N/A until a supply source is verified.
- The route's cache is in memory, so it can reset between serverless instances.
