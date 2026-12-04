> Current release: [5 December verification and deployment notes](FINAL-RELEASE.md). Historical statements below may be superseded.

# Current status

The [25 November MVP release notes](RELEASE-MVP.md) supersede the historical checkpoints below. Live integrations and browser acceptance limitations are explicitly recorded there.

# Verification and unfinished work

## Checkpoint: 19 November 2026

| Check | Result |
| --- | --- |
| Production build after Wagmi 3.7.11 update | Passed |
| Unit tests | 34 passed across 4 files after backup follow-up fixes |
| Solidity compiler | solc 0.8.28 passed |
| Local EVM integration | Passed after explicit deployment gas fix |
| Foundry execution | Not run; forge not installed |
| Live AI provider | Not run; credentials/model IDs missing |
| Licensed Twelve Data retrieval | Not run; key missing |
| Coinbase public metadata API | External verification pending |
| PostgreSQL migrations and persistence | Not exercised against a real database |
| Wallet + Base Sepolia registration | Not run; deployed address and funded test wallet missing |
| Public deployment | Not performed |

## Interrupted commands and findings

- Initial sandbox npm requests failed with EACCES. Approved network execution installed dependencies successfully.
- First Vitest invocation failed because the Windows sandbox prevented compiler access to parent directories. The approved test execution passed all 22 tests; no test failures were suppressed.
- Initial local contract deployment supplied no explicit gas. Ganache returned an address but no runtime bytecode. The test now asserts deployment success and code presence and supplies 2,000,000 deployment gas; all listed contract checks then passed.
- Wallet dependencies were upgraded from Wagmi 2 to 3.7.11, removing hundreds of obsolete transitive packages. The subsequent build passed.
- `npm audit fix` encountered bundled Ganache dependencies and an fsevents platform error on Windows. Outstanding dependency advisories must be resolved or explicitly documented before public release. No forced major upgrade was applied blindly.
- A read-only public Coinbase API check was not executed because automatic approval review hit an account usage limit. This was a review failure, not a finding that the action was unsafe. The adapter is based on official documentation but live behavior is unverified.
- Initial GitHub auth check inside the restricted sandbox misleadingly reported invalid credentials. A permitted network check confirmed the existing `mina1963` session was valid.

## Next verification work

1. Expand AI failure and HTTP integration tests; preserve fail-closed behavior.
2. Test malformed upstream data, session ownership, and API error paths.
3. Verify UI CSV import, simulator, and strategy flows at desktop/mobile sizes.
4. Resolve test-tool dependency advisories, configure lint, rerun all checks.
5. With owner-provided credentials, record a real full analysis and independently verify a Base Sepolia commitment.

Tests use explicit synthetic fixtures only as test inputs. They are not real market data, real AI completions, users, or public-chain activity.

## Backup follow-up

The original checkpoint `cb976cb856f7d6e6be072d88ecc0f9f71d5282d6` was pushed to the private repository `https://github.com/xBourne16/stockpilot-ai`; the remote SHA was verified. The original source ZIP was retained without modification (SHA-256 `84e7d86077ed5c840b0f08c1f6eeca15fa804504e536450175a99e533e31a6a4`).

Follow-up tests exposed and fixed three boundary issues: blank CSV cells/duplicate headers, non-finite backtest costs, and unrelated API responses setting report session cookies. New tests verify AI HTTP errors, truncated output, malformed JSON, invented citations, and invalid schemas all fail without invoking Judge. Unit tests (34), local EVM tests, and production build passed again. Live provider, PostgreSQL, public-chain, lint configuration, dependency advisory cleanup, and full browser acceptance remain pending.
