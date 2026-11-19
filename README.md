# STOCKPILOT AI

**Three Minds. One Market. Verifiable Intelligence.**

An equity research terminal with separate Bull, Bear, and Judge AI calls, evidence-linked reports, paper portfolio accounting, daily-history backtesting, and a report commitment contract targeting Base Sepolia. No real-money trading.

## Current verified state — 19 November 2026

- Next.js production build and TypeScript compilation passed after the Wagmi 3 upgrade.
- 34 unit tests passed: accounting, backtest timing and costs, CSV validation, report hashing, citation validation, AI success/failure orchestration using a mocked transport, session behavior, origin/token checks, and concurrency limits.
- Solidity 0.8.28 compiled and ran on a local EVM. Deployment, bytecode presence, registration events, timestamps, duplicate/zero-hash rejection, and publisher isolation passed. The test harness was corrected to supply sufficient deployment gas.
- Desktop interface was opened locally. Broader browser acceptance checks are pending.
- No live AI generation, licensed market retrieval, PostgreSQL connection, or public Base Sepolia transaction has been verified. No public deployment or competition submission has been made.
- There are no fabricated market prices or AI reports in the application. Test fixtures are confined to tests. CSV imports are explicitly user-provided and unverified.

See [verification notes](docs/VERIFICATION.md), [architecture](docs/ARCHITECTURE.md), [deployment](docs/DEPLOYMENT.md), and [competition preparation](docs/COMPETITION.md).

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

Foundry tests are also included: from `contracts/`, run `forge test`. Foundry was not installed on the initial workstation; the alternative local EVM test uses the same Solidity source. Dependency advisory cleanup and an explicit lint configuration remain tracked in verification notes.

## Important boundaries

The three roles are independent requests, not proof of statistically independent models or opinions. Evidence is currently price/volume plus optional issuer token metadata, not earnings/news research. Citation-ID validation does not prove a claim follows from its source. A report hash proves exact content and a publisher's registration time, not financial correctness.

Paper trades live in this browser's local storage. Reports belong to an opaque HttpOnly session cookie; export them for backup. Losing that cookie loses access to server history. No cross-device account recovery is implemented.

No affiliation, endorsement, eligibility guarantee, investment advice, or return promise is claimed.
