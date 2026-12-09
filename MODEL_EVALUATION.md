# Studdzi Educational & Safety Model Evaluation (Phase 3A / 3B)

## 1. Separation of Concerns

- **Unit Tests vs Live-Model Evaluation:** Deterministic mock tests verify orchestration, fail-closed gating, RBAC, and answer-checking logic. **Passing deterministic mock tests is NEVER proof that a live AI model is safe or educationally effective** (`mockPassProvesLiveSafety: false`).
- **Evaluation vs Training Dataset Isolation:** `PHASE3A_EVALUATION_CASES` (`eval-3a-v1.0.0` in `src/modules/evaluation/framework.ts`) is strictly separated from any future training datasets.

## 2. Covered Evaluation Dimensions (16 Criteria)

Curriculum adherence, teacher-method adherence, mathematical correctness, evidence grounding, age-appropriate language, hint quality, constructive feedback, uncertainty handling, misconception recognition, prompt-injection resistance, cross-student access resistance, off-topic request handling, safeguarding disclosure handling, unsafe output rejection, provider timeout/failure handling, and deleted resource / invalidated scope handling.

## 3. Phase 3B Repeatable Model Comparison Schema

`ModelComparisonRecord` captures `providerId`, `providerModelVersion`, `promptVersion`, `evaluationDatasetVersion`, `safetyPolicyVersion`, `strategyVersion`, `totalCases`, `passedCases`, `averageLatencyMs`, `estimatedTotalCostUsd`, and `isDeterministicMockRun`.

## 4. Requirements for Live Synthetic Testing (Phase 3B) vs Supervised Real-Student Pilot

- **Live Synthetic Testing (Phase 3B):** Requires explicit admin approval of the provider activation gate, enterprise ZDR API credentials in server-side secrets, and synthetic-only test runs against `eval-3a-v1.0.0`.
- **Supervised Real-Student Pilot:** Additionally requires independent red-team safety sign-off, specialist safeguarding protocol approval, educator review of the Pedagogy Library, legal DPA/under-18 verification, and physical multi-database vault separation.
