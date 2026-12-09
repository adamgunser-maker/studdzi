# Studdzi Phase 3B API Cost Controls

Implemented in `src/lib/ai/pricing-and-spending.ts` and persisted in PostgreSQL (`AiSpendingLedgerEntry` and `AiEvaluationGateControl`):

| Control | Enforced Value | Enforcement Layer |
| --- | --- | --- |
| Phase 3B cumulative expenditure cap | **US$2.00** | Pre-call reservation against PostgreSQL ledger |
| Per-evaluation-run cap | **US$0.50** | Pre-call reservation per `runId` |
| Per-individual-request cap | **US$0.05** | Pre-call worst-case token cost check |
| Live concurrency limit | **1 request at a time** | Server-side concurrency mutex |
| Output token & input bounds | `maxOutputTokens <= 450`, `maxInputChars <= 8000`, `maxImageBytes <= 1.5 MB` | Adapter payload builder |
| Automatic expensive-model fallback | **Disabled** | Explicit model ID only |
| Unverified model pricing | **Blocked (`UNVERIFIED_MODEL_PRICING`)** | Verified pricing registry |
| Emergency kill switch | **Immediate persistent block** | `/admin/evaluation` -> `AiEvaluationGateControl` |

**Important Disclaimer:** These are conservative application-level controls reconciled against returned OpenAI token usage (including `reasoning_tokens`). They complement—and do not replace—OpenAI's project-level US$5 hard monthly billing limit.
