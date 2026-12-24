# ToknCap

Mobile-first market data for Bitcoin Cash CashTokens traded on [Cauldron](https://docs.riftenlabs.com/cauldron/). No account, no API key and no backend: your browser reads public data directly.

**Live:** https://tokncap.pages.dev

## Features
- **Token list:** price in USD or BCH, change over 12h, 24h, 3d, 7d, 1y or all time, TVL, 24h volume and sparklines.
- **Search and filters:** name, symbol or category ID, minimum TVL, featured tokens, sorting.
- **Token page:** candlestick or line chart with SMA 20, EMA 50, RSI 14, volume, log scale and price levels, plus recent transactions.
- **Embeds:** a compact price card for any website.
- Light and dark themes, IPFS token logos with gateway fallbacks, choice of block explorer.

## How to use
1. Open the list and search or sort to find a token.
2. Tap it to open its page in a new tab.
3. Pick a timeframe and candle size, then turn chart tools on or off. To mark a price, tap **Add level**, then tap the chart.
4. Scroll down for transactions, and tap an ID to open it in a block explorer.
5. Use **Copy link** or **Copy embed code** to share.

## Embed a token
```html
<iframe
  src="https://tokncap.pages.dev/embed?id=CATEGORY_ID&theme=dark"
  width="100%" height="360" style="border:0;max-width:480px"
  loading="lazy" title="ToknCap token price"></iframe>
```
`CATEGORY_ID` is the token’s 64-character category ID.

| Parameter | Values | Default |
|---|---|---|
| `id` | category ID (required) | |
| `theme` | `dark`, `light` | visitor’s saved choice, else config |
| `currency` | `USD`, `BCH` | config |
| `tf` | `12h`, `24h`, `3d`, `7d`, `1y`, `max` | config |
| `info` | `1` adds token details to the embed (use a taller frame) | off |

The same parameters work on the shareable page, `/token?id=CATEGORY_ID`.

## About the data
| Data | Source |
|---|---|
| Tokens, prices, TVL, volume, candles, transactions | Riften Labs Cauldron indexer |
| BCH/USD | Delphi oracle, through the same indexer |
| Names, symbols, logos | BCMR metadata |

- Only Cauldron pools are counted. TVL is both sides of those pools.
- Charts are priced in BCH.
- Transactions show type, time and confirmation status, not amounts or buy/sell. Times are estimates.
- Supply and market cap show N/A until a verified supply source exists.
- Data can be delayed or unavailable. This is not financial advice.

## Development
Requires Node.js 18.18 or later.

```bash
npm install
npm run dev         # http://localhost:3000
npm run typecheck
npm test            # offline tests
npm run check:live  # calls the real APIs, takes a few minutes
npm run build       # static site in out/
```

### Deploy to Cloudflare Pages
Set the build command to `npm run build` and the output directory to `out`. Any static host that serves `/token` from `token.html` also works.

### Stack
Next.js (static export), React, TypeScript, Tailwind CSS, TanStack Query, Lightweight Charts by TradingView, Font Awesome.

### Layout
| Path | Contents |
|---|---|
| `app/` | pages: list, `token`, `embed` |
| `components/` | UI |
| `lib/api/` | indexer and oracle clients |
| `lib/` | validation, stats, indicators, config |
| `public/config.json` | settings |
| `tests/` | unit tests |

## Configuration
Edit `public/config.json`. Invalid values are reported and replaced with defaults.

| Key | Purpose |
|---|---|
| `appName`, `logoUrl`, `colors` | branding and theme colors (tab icon: `app/icon.svg`) |
| `defaultTheme`, `defaultCurrency`, `defaultTimeframe` | starting view |
| `defaultSort`, `defaultSortDirection`, `tokensPerPage`, `minTVL` | list behavior |
| `timeframes`, `refreshIntervalSeconds` | timeframe buttons, list refresh |
| `featuredTokens`, `hiddenTokens`, `showHiddenTokens` | curation by category ID |
| `enableChart`, `enableSearch` | feature switches |
| `ipfsGateway` | first gateway tried for IPFS logos |
| `explorers`, `defaultExplorer` | block explorers; `{txid}` in `txUrl` is replaced |
| `repoUrl` | GitHub button |
| `donation` | BCH and CashToken donation addresses |

**Running a fork?** Change `donation`, `repoUrl` and `explorers` to your own.

## Verified tokens
A token shows **✓ Verified** when its category ID is in `public/verified-tokens.json`, and ⚠️ otherwise. Run `npm run update:verified` to rebuild the list: a listed token is verified when it is not in Cauldron’s BCMR-only list (`https://indexer.riften.net/bcmr/tokens`). Then commit and redeploy. It is not an endorsement or investment advice.

### Get your token listed
Open an issue, or a pull request that adds one entry:

```json
{ "id": "64-character category ID", "symbol": "ABC", "name": "Token name" }
```
In the pull request, link proof that you control the token, such as a post on the project’s official website or account that mentions the request. A maintainer reviews and approves each one.

### For maintainers
```bash
npm run candidates              # writes candidates.json from the live list
npm run update:verified         # rebuilds the verified list (replaces BCMR-only entries)
npm run verify -- ID1 ID2       # manual add; the next update removes it if BCMR-only
```

## Contributing
Issues and pull requests are welcome. Please run `npm run typecheck` and `npm test` before opening one.

## License
[MIT](LICENSE)
