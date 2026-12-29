# STOCKPILOT AI — Changelog

## 2026-12-27 · v1.1 · AI Track Record

Post-submission development: a new private workspace view compares the Judge's saved directional verdicts with subsequent market movements.

- Evaluate 5 or 20 observed sessions for a selected research symbol, using the existing market endpoint.
- Use the first next-session open and the selected session close from the same adjusted underlying equity series, strictly after the New York report date.
- Show aligned, opposed, flat, pending, non-directional and unavailable results; calculate alignment only from aligned/opposed outcomes.
- Verify the existing canonical report hash locally, and export an outcome ledger with report hash, model, source timestamps and evaluation window.
- Keep existing report schema, storage, AI provider quota, wallet integration and Base Sepolia registry unchanged.
- The Bull and Bear perspectives are not scored: they are deliberately opposing research roles rather than timed forecasts.

The original Judge verdicts do not specify a forecast horizon. This feature measures retrospective directional alignment, not forecast accuracy or returns from trading. It is limited to the existing 30-report session history; repeated reports count separately. Missing observations and provider adjustments may affect evaluations. Mixed, insufficient-evidence, flat and unavailable results are excluded from the directional denominator. Tokenized reports use underlying equity prices, not token prices.

No production deployment or onchain registration is implied by these development notes.

### Preview deployment compatibility

Vercel preview analysis requests use the exact server-provided `VERCEL_BRANCH_URL` when available. Production retains its configured `APP_ORIGIN`; other origins, missing origins and invalid evaluator tokens are rejected. No wildcard origin permissions are introduced.

### Analysis latency and feedback

- Ask each analyst for concise, distinct, grounded claims and clear limitations, without reducing schema validation or token-budget retry headroom.
- Measure each provider response and complete agent duration using safe structured logs (role, attempt, elapsed time and outcome; no credentials or prompts).
- Display actual elapsed request time during analysis and actual end-to-end completion time for the newly returned report.
- Preserve the free provider configuration, parallel Bull/Bear calls, Judge ordering, report export/hash, rate limits and persistence. Actual provider speed varies and must be measured in deployment; no speedup is guaranteed.

### Preview-only Judge latency experiment (2026-12-28)

- For the explicitly configured free NVIDIA Nemotron 3.5 Super VL Judge in Vercel preview only, request optional reasoning off on the first attempt. Preserve full evidence and both independent opinions, schema validation and citation checks. Retry with the existing low-effort settings on a parameter rejection, length or schema failure; never substitute scripted content.
- Record provider-reported model and numeric token usage when supplied, together with requested reasoning mode and elapsed time. No report content or credentials are logged.
- Production and other model settings are unchanged. This experiment may reduce analytical quality or increase retries; compare actual report quality and speed before considering production adoption.

### Preview-only Bear latency experiment (2026-12-29)

- Extend the optional-reasoning-off first attempt to the fixed free NVIDIA Bear. When Vercel preview already has the fixed NVIDIA Judge and Bear is configured as the dynamic free OpenRouter router, pin Bear to the same free NVIDIA model for this experiment. Record the selected Bear model in the report; do not override other explicit Bear models or change production model selection.
- Bull remains a separate unchanged call. Bear and Judge remain separate roles and requests, although they may use the same model. Retain the low-effort retry and all schema/evidence validation.
- No additional environment variables, paid models or report structure changes. Production adoption requires live quality and latency validation; model diversity may be reduced in the experiment.

### Preview-only consistency and model stability experiment (2026-12-29)

- Additional live runs: MSFT 35.3 s, NVDA 68.7 s, versus AAPL 24.6 s. NVDA Bull took 51.368 s on the dynamic free router; all six additional agent calls completed on the first attempt. MSFT also exposed a contradictory current-close/mean comparison in the Bear thesis and duplicated fields in the Judge thesis.
- For the existing NVIDIA Judge preview trial, pin the dynamic free Bull router to Liquid LFM3-1.7B (free), previously observed in the MSFT run. Preserve mandatory reasoning, distinct model families, explicit model configuration and production behavior. Speed remains unverified for the fixed Bull model.
- Supply server-calculated price relationships and reject recognized reversed current-close comparisons or repeated output fields. Retry once with corrective feedback, then fail closed. This is a narrow English-language validation guard, not comprehensive semantic or investment accuracy verification; retries can increase latency. The stored report structure and hash protocol remain unchanged.

### Preview-only free Bull fallback (2026-12-29)

- A live preview Bull request returned HTTP 429 in 136 ms; Bear completed in 6.720 s, and no report was saved. The logs alone do not distinguish model capacity from shared account quota.
- For the existing dynamic-Bull preview trial only, use OpenRouter's native ordered model fallback list: free Liquid first, free NVIDIA second. No paid model, alternate credential, explicit model override or app-level retry on HTTP 429. The gateway continues to enforce account quotas. Other roles retain their existing settings.
- Require the returned Bull model to be one of the two allowed IDs before accepting output. Preview reports record the provider-reported model when available; the fallback request requires it. Logs distinguish requested and served model and whether a fallback was used. Keep all existing citation, schema, evidence checks and report hash rules.
- Model fallback can reduce model-family diversity and increase latency. Live fallback behavior and speed require deployment validation; a final 429 remains a failure, not a partial report. Production routing is unchanged.

### Preview-only fast Bull experiment (2026-12-29)

- Live MSFT completed in 57.4 s with corrected price comparisons. The Bull fallback successfully served NVIDIA after requesting Liquid: 49.159 s, 2,681 completion tokens including 2,306 reasoning tokens. Bear took 7.670 s and Judge 7.203 s.
- For the existing dynamic-Bull NVIDIA-Judge Preview trial, send Bull directly to the free NVIDIA model with optional reasoning disabled on its first attempt. Liquid requires reasoning, so the free ordered fallback list (NVIDIA then Liquid) is used only during the existing bounded low-effort validation/parameter retry. Terminal HTTP 429 never triggers an app-level retry. Explicit Bull configuration and production requests remain unchanged.
- The three roles still have separate requests, prompts and validated outputs; Bull and Bear stay parallel and Judge receives both. All may now share one model family, reducing diversity. Model identity is checked against the actual permitted request models. Existing citations, consistency guards, quotas and report integrity remain unchanged.
- Live latency and analytical quality need fresh validation; the faster configuration may still be rate limited or need retries. No paid model or production deployment is introduced.

### Preview-only citation-constrained regeneration (2026-12-29)

- Fast Bull returned in 6.993 s but cited an unknown evidence ID; Bear completed in 4.700 s. Judge was not called and no report was saved.
- In the existing preview trial, constrain the provider response schema to the exact evidence IDs supplied with each request (including the token reference when present), and explicitly list them in the prompt. Independent local citation validation remains mandatory.
- If the first answer still cites an unknown ID, retry only that role with corrective feedback and the existing low-effort settings. The existing two-attempt total limit is unchanged. Reject persistent invalid IDs without rewriting citations or saving partial output. Log role and attempt only, never model-generated invalid IDs.
- All other checks, explicit model configuration, free-only trial routing, terminal 429 behavior, report structure/hash and production behavior remain unchanged. Live performance and quality require verification.

### Preview-only coordinated price comparison guard (2026-12-29)

- MSFT live report completed in 19.2 s (Bull 5.342 s, Bear 11.541 s, Judge 7.153 s; all HTTP 200, first attempt). Citation checks passed, but Bull incorrectly stated that 463.73 was above both the 259-session average 446.33 and the initial close 472.48. Judge stated the relations correctly. This demonstrates that valid citations are not sufficient to establish factual correctness.
- Extend the existing narrow English-language guard to recognize explicit coordinated current-close price comparisons, numeric reference labels, arbitrary session counts and mixed comparison directions. Test the observed Bull sentence, correct comparisons, hypothetical/disjunctive statements and unrelated clauses. Prompt now asks for separate price comparisons. Use the existing bounded corrective retry; do not rewrite AI outputs or relax citation validation.
- No model, provider, timing, quota or production changes. This guard remains deliberately narrow: it is not a comprehensive numerical or semantic verifier. Review live report quality before production release; retries may increase latency.

### Opt-in production fast analysis preparation (2026-12-29)

- Add a Vercel Production-only `AI_FAST_ANALYSIS_ENABLED=true` preset; unset or other values preserve legacy behavior.
- Require the exact OpenRouter HTTPS endpoint and supported free model identifiers before enabling the preset. Preserve parallel Bull/Bear, dependent Judge, bounded validation retries, citation constraints, narrow numerical consistency checks and verified free-model provenance.
- Keep Preview behavior, access and visitor quotas, persistence, report integrity, and contracts unchanged. Production activation is a separate release step; no live latency or quality guarantee is implied.
