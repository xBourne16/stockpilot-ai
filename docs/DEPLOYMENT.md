> Current release: [5 December verification and deployment notes](FINAL-RELEASE.md). Historical statements below may be superseded.

# Deployment preparation

This is a prepared Node application, not a deployed service. Do not advertise a live URL until the acceptance checks below succeed.

1. Provision PostgreSQL, a Node 24 host, and HTTPS. Install dependencies with `npm ci`.
2. Set environment variables in the host secret manager. Set `APP_ORIGIN` to the exact public origin. Review Twelve Data display/redistribution entitlements.
3. Run `npm run db:migrate`, `npm run build`, then `npm start`. For standalone hosting, copy `.next/static` alongside `.next/standalone/.next/static` and run the standalone server, following Next.js deployment documentation.
4. Use a single process while rate limiting is in memory. Set provider-side spending caps. For multiple replicas, add a durable shared quota store first.
5. Configure the AI models and run a real analysis. Inspect every citation, export the JSON, restart the server, and verify the saved report remains available to the same session.

## Base Sepolia

Network: Base Sepolia, chain ID 84532. Use test ETH only. Keep deployer keys in a wallet or encrypted Foundry keystore, never in this repository or command history.

```sh
cd contracts
forge build
forge test
forge create src/ReportRegistry.sol:ReportRegistry --rpc-url https://sepolia.base.org --account YOUR_ENCRYPTED_KEYSTORE_ACCOUNT --broadcast
```

Record the actual deployment transaction, address, chain ID, compiler version and commit. Set `NEXT_PUBLIC_REGISTRY_ADDRESS` before rebuilding the frontend. Verify source on the block explorer separately; no verification is implied by the above command.

Connect an injected wallet, create a real report, register it, wait for the receipt, export the report, and independently read `registeredAt(publisher, hash)`. Check that changing one report field changes the hash. Do not claim a public-chain proof from a local EVM test.

## Release gates

- Tests, typecheck, build, and dependency review pass.
- PostgreSQL migrations and ownership isolation pass against the target database.
- Market and AI providers succeed with real credentials; failures never produce substitute data.
- Wallet chain switching, declined signature, reverted transaction, and successful confirmation are exercised.
- Responsive UI and keyboard navigation reviewed.
- Privacy, data licensing, and project eligibility reviewed by the owner.

## Low-cost MVP release
See [RELEASE-MVP.md](RELEASE-MVP.md) and the repository-root render.yaml. npm start now copies standalone static assets automatically; STOCKPILOT_HOST controls the binding. The Blueprint is prepared but has not been deployed.


## V1.1 staged fast-analysis release (Vercel)

- Keep the existing Production deployment and settings unchanged while the feature branch is reviewed. The fast preset is off by default on Production; Preview retains its existing trial behavior.
- Before a separately approved production rollout, check that the exact `APP_ORIGIN`, database, registry and access configuration are correct. Do not copy Preview secrets or origins into Production.
- Deploy the reviewed commit with `AI_FAST_ANALYSIS_ENABLED=false` (or unset), scoped to Production; then verify application access, visitor limits, owner access, saved reports and the new AI Track Record page.
- For a separately approved fast-preset activation, confirm `AI_BASE_URL=https://openrouter.ai/api/v1` and each of `AI_MODEL_BULL`, `AI_MODEL_BEAR`, `AI_MODEL_JUDGE` is either `openrouter/free` or `nvidia/nemotron-3.5-super-vl:free`. Set `AI_FAST_ANALYSIS_ENABLED=true` for Production only and redeploy the approved Production commit. Other values do not activate the preset; incompatible configurations fail closed before provider calls.
- The preset starts three distinct role requests on the same free NVIDIA model, with Bull/Bear parallel and Judge after both validate. An eligible Bull validation/parameter retry may use the ordered free NVIDIA/Liquid model list with low reasoning. Bear/Judge retain only NVIDIA. All returned model identifiers must be verified against the requested allowlist. No paid-model fallback, extra credential, or automatic retry on HTTP 429 is introduced.
- Verify a fresh report with the existing owner token locally (never share the token), all three role timings, model IDs, citations, computed facts and export hash. Confirm Track Record and Base Sepolia registration lookup; visitor quotas and errors must remain enforced. Monitor latency and provider failures across symbols; Preview timings are not a Production SLA and validation is not exhaustive factual verification.
- Roll back fast mode by setting the Production flag to `false` and redeploying the approved commit. If the release itself regresses, restore the previous known-good deployment. No schema migration is required for this flag. The legacy routing/validation path returns when the flag is off.
