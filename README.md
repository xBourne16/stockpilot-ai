# STOCKPILOT AI

**Three Minds. One Market. Verifiable Intelligence.**

An equity research terminal with separate Bull, Bear, and Judge AI calls, evidence-linked reports, paper portfolio accounting, daily-history backtesting, and a report commitment contract targeting Base Sepolia. No real-money trading.

## Competition release — 5 December 2026

[Live Vercel application](https://stockpilot-ai-dusky.vercel.app/) · [Verified release and deployment notes](docs/FINAL-RELEASE.md) · [English video script](docs/DEMO-SCRIPT-EN.md)

- Auto-loading equity history with dated PostgreSQL fallback snapshots; no invented prices.
- Opt-in visitor AI access: two attempts per session and six shared attempts per UTC day, enforced atomically in PostgreSQL.
- Independent Bull/Bear calls followed by Judge; cited evidence and explicit risk/limitation sections.
- Coinbase token reference catalog, NAV timestamps and Base mainnet explorer links; token values remain separate from underlying equity prices.
- Paper portfolio, next-open SMA backtesting, exported reports and Base Sepolia commitments.

Architecture: Next.js/React UI → server-only provider adapters → validated evidence → Bull/Bear → Judge → canonical Keccak-256 → Prisma/PostgreSQL → optional wallet registration. API secrets never enter the browser. The scripted demo is explicitly labeled and never represented as a real model response.

### Existing onchain deployment

Base Sepolia (84532): [ReportRegistry 0x1D7D912BD093432dfB32F171a03dCD26645fA10F](https://sepolia.basescan.org/address/0x1D7D912BD093432dfB32F171a03dCD26645fA10F).
[Deployment receipt](https://base-sepolia.blockscout.com/tx/0xe38bb6c9a23045c25d821693c3603af746280cf1d90a4b7346faa4f84aa4e9fc) · [Successful report registration](https://sepolia.basescan.org/tx/0xcf97720df00e45291e104763183b676d8cd57e123381d44e3e4712da612fef61).
Both receipts and registry state were independently read on 4 December. The contract is unchanged. This proves registration, not financial accuracy. The original registered report JSON was not independently inspected.

The live application's market/catalog endpoints and paper buy/sell/backtest flows were verified. The new visitor access and automatic-load release requires the Render migration/deployment steps in the release notes; do not infer rollout from this README alone. The owner has tested real report registration. A fresh live three-agent generation remains a post-rollout check.

See [verification notes](docs/VERIFICATION.md), [architecture](docs/ARCHITECTURE.md), [deployment](docs/DEPLOYMENT.md), and [competition preparation](docs/COMPETITION.md).

## Post-submission development — 27 December 2026

- **AI Track Record** (v1.1): evaluate recorded Judge directional verdicts over 5 or 20 subsequent observed sessions using matching adjusted equity history. Includes an outcome ledger, report hashes and JSON export; no invented performance metrics.
- Read [the changelog](docs/CHANGELOG.md) for the methodology and limitations. Deployment status must be confirmed separately.

## Run locally

Requires Node.js 22.12+ or 24, npm, and optionally PostgreSQL. Versions are resolved in `package-lock.json`.

```sh
npm ci
cp .env.example .env.local
npm run db:generate
npm run dev
```

On PowerShell use `Copy-Item .env.example .env.local`. Open the URL printed by Next.js. The server binds to `127.0.0.1` by default.

Without external credentials, import your own daily USD CSV through Stock explorer or Setup to exercise charts, virtual trades and Strategy lab. Required columns: `date,open,high,low,close,volume`. Dates use YYYY-MM-DD. Default backtest needs at least 32 observations. Data must be authentic to your intended use; the app does not verify uploaded data provenance.

## Enable integrations

Set server environment variables from `.env.example`. Never commit real `.env` files.

| Variable | Purpose |
| --- | --- |
| `MARKET_API_KEY` | Your licensed Twelve Data daily USD history key |
| `AI_API_KEY`, `AI_BASE_URL` | OpenAI-compatible Chat Completions endpoint supporting JSON mode |
| `AI_MODEL_BULL`, `AI_MODEL_BEAR`, `AI_MODEL_JUDGE` | Model IDs available to your provider; may be different models |
| `ANALYSIS_ACCESS_TOKEN` | Strong shared evaluator access secret; enter in Setup, not a provider key |
| `DATABASE_URL` | PostgreSQL URL; required for report persistence in production |
| `APP_ORIGIN` | Exact browser origin, including protocol and port |
| `NEXT_PUBLIC_REGISTRY_ADDRESS` | Deployed Base Sepolia registry address; public, not a secret |
| `NEXT_PUBLIC_BASE_RPC_URL` | Public browser-compatible Base Sepolia RPC URL |

Prisma CLI reads `.env`, not `.env.local`; export `DATABASE_URL` before `npm run db:migrate`, or use an ignored `.env` for CLI commands. Development report storage falls back to ignored local files only when `DATABASE_URL` is absent. Production does not silently fall back to files.

## Checks

```sh
npm test
npm run contract:test
npm run typecheck
npm run build
```

Foundry tests are also included: from `contracts/`, run `forge test`. Foundry 1.7.1 passed all 3 contract tests using Solidity 0.8.39. The alternative local Anvil test uses the same contract. ESLint is configured; see the dated security and verification results in the release notes.

## Important boundaries

The three roles are independent requests, not proof of statistically independent models or opinions. Evidence is currently price/volume plus optional issuer token metadata, not earnings/news research. Citation-ID validation does not prove a claim follows from its source. A report hash proves exact content and a publisher's registration time, not financial correctness.

Paper trades live in this browser's local storage. Reports belong to an opaque HttpOnly session cookie; export them for backup. Losing that cookie loses access to server history. No cross-device account recovery is implemented.

No affiliation, endorsement, eligibility guarantee, investment advice, or return promise is claimed.
