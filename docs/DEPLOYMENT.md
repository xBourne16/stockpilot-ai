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
