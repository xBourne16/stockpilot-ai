# Architecture

Next.js App Router serves a React/TypeScript terminal. Tailwind v4, custom dark styling, shadcn-style Radix Button, and Framer Motion provide presentation. Wagmi and Viem connect injected wallets to Base Sepolia.

## Research pipeline

1. Server validates a USD equity symbol and requests daily history from Twelve Data. It drops the current New York date to avoid partial daily sessions, validates OHLC bounds, sorts dates, and caches for five minutes.
2. Deterministic evidence includes the last close/volume, price-window return, observed distribution, and limitations. Optional Coinbase token metadata is retrieved separately; NAV is never treated as an executable token quote.
3. Bull and Bear calls run concurrently with separate role prompts. Judge receives both validated outputs and the same evidence. Every output must match the schema; unknown evidence IDs and incomplete completions fail the request.
4. The full report includes evidence, market history, model IDs, scope and timestamps. Canonical v1 recursively sorts object keys, retains array order, and JSON-encodes UTF-8. Viem Keccak-256 hashes those bytes.
5. Prisma stores the report under a hashed random session identity in PostgreSQL. Development-only file storage is available without a database. Browser exports retain the full report and hash.
6. Wallet registration calls `register(bytes32)` on Base Sepolia. The contract records `registeredAt[publisher][hash]` and emits an event. The UI simulates the transaction and waits for two confirmations before success.

## Accounting and backtesting

The paper ledger begins with 10,000,000 cents. Whole-share buys/sells use integer cents, reject insufficient cash/shares, and realize profit using rounded average cost, releasing the exact remaining basis on full liquidation.

Backtests use prior completed closes for the SMA signal and the next open for execution. Both SMA and buy/hold begin after the same warm-up. Costs apply per side; equity is marked daily. Sharpe assumes zero risk-free rate and 252 sessions per year. Taxes, liquidity limits, and independent dividend cash flows are not modeled.

## Security and limits

Provider keys remain server-only. AI generation requires an origin match and shared access token checked using a timing-safe comparison. In-process limits allow two concurrent jobs, five jobs per session/hour, and thirty globally/hour. These limits reset on process restart and are not distributed: deploy one instance or add durable rate limiting before scaling. Configure provider spending caps.

Cookie ownership is anonymous access control, not verified identity. Blockchain publishers may register arbitrary hashes; registration is not an attestation from STOCKPILOT or an issuer. Never infer accuracy or eligibility from a commitment.
