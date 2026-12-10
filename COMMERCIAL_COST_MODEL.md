# Studdzi Commercial API Cost Model (Phase 4B)

Grounded in **measured Phase 4B API costs** (`fixtures/phase4b-eval-results.json`, verified pricing registry). Infrastructure costs (PostgreSQL hosting, compute, encrypted object storage, managed auth, malware scanning, monitoring, support, and safeguarding operations) are **excluded** from API-only totals and listed separately below.

## 1. Measured Unit Costs (Phase 4B)
- **Routine Tutor Turn (`gpt-6-luna`):** `$0.000121 / turn` (12 measured calls, avg 2,196 ms).
- **Complex Tutor Turn (`gpt-6.1-sol`):** `$0.001704 / turn` (12 measured calls, avg 3,810 ms).
- **Vision Page Extraction (`gpt-6-luna`, `detail: low`):** `$0.000139 / page`.
- **Vision Page Extraction (`gpt-6.1-sol`, `detail: low`):** `$0.002620 / page` (projected `detail: high` ~2.5× = `$0.00655 / page`).
- **Safety Moderation (`omni-moderation-latest`):** `$0.000000 / call` (free OpenAI endpoint; measured 150–774 ms).
- **Deterministic Processing (SLM v0.4.0, Mastery/Retention, Dynamic Planner, local PDF `unpdf` text extraction, 9-stage regex safety):** **`$0.00` API cost**.

## 2. Projected API-Only Costs (Recommended Hybrid Routing: 85% `gpt-6-luna` / 15% `gpt-6.1-sol`, +10% retry buffer)
Blended tutor turn cost: `0.85 × $0.000121 + 0.15 × $0.001704 = $0.000358 / turn` (`$0.000394` with 10% retry buffer).

| Workload | Low Usage | Expected Usage | High Usage |
| --- | --- | --- | --- |
| 5-minute study interaction (4–8 turns) | `$0.0016` | `$0.0024` | `$0.0035` |
| 15-minute study relay (10–18 turns) | `$0.0039` | `$0.0055` | `$0.0079` |
| 30-minute study session (20–36 turns) | `$0.0079` | `$0.0110` | `$0.0158` |
| 12-page revision booklet (text PDF vs scanned vision) | `$0.0000` (text PDF) | `$0.0180` (mixed) | `$0.0786` (all `detail: high` vision) |
| 7-day assessment preparation journey | `$0.035` | `$0.068` | `$0.145` |
| Moderately active student / month (~14 relays + 2 booklets) | `$0.07` | `$0.14` | `$0.32` |
| **100 Monthly Active Students (API only)** | **$7 / mo** | **$14 / mo** | **$32 / mo** |
| **1,000 Monthly Active Students (API only)** | **$70 / mo** | **$140 / mo** | **$320 / mo** |
| **10,000 Monthly Active Students (API only)** | **$700 / mo** | **$1,400 / mo** | **$3,200 / mo** |

## 3. Excluded Non-API Infrastructure & Operational Costs
Must be budgeted separately before commercial launch: managed PostgreSQL (3 physical vaults), application hosting/CDN, encrypted private object storage, managed identity/OIDC + guardian verification fees, production antivirus/malware scanning, observability/SIEM, legal/privacy compliance, and human safeguarding/educator review operations.
