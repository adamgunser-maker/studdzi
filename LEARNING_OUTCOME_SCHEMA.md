# Studdzi Learning Outcome Schema & Mastery Governance (Phase 3A)

## 1. Structured Vault 1 Recording (`src/modules/tutor/session-engine.ts`)

Every evaluated student answer records a structured `LearningOutcome` in Vault 1 under transaction-scoped `studdzi_vault1_runtime`:
- Approved `subjectId`, `objectiveId`, `studySessionId`
- `outcomeType`: combines the 7-state `AnswerEvaluationVerdict` (`CORRECT`, `PARTIALLY_CORRECT`, `INCORRECT`, `CORRECT_WITH_WRONG_WORKING`, `PROHIBITED_METHOD`, `AMBIGUOUS`, `UNABLE_TO_EVALUATE`) with `PerformanceMode` (`INDEPENDENT` vs `ASSISTED`)
- `scoreNormalized` (0..1; assisted correct answers are explicitly capped at 0.72 so they never equal independent mastery)
- `confidenceBand` (`INDEPENDENT_DEMONSTRATED`, `ASSISTED_PROVISIONAL`, `DEVELOPING`)
- `misconceptionTags` (structured categories such as `added-denominators-directly`, `omitted-remainder`, `prohibited-assessment-method`)
- `strategyKeyUsed` (`<strategyKey>@<strategyVersion>`)

## 2. Integrity, Idempotency & Access Rules

- **Student-Only Creation:** `SUBMIT_STUDY_TURN` and `RECORD_LEARNING_OUTCOME` strictly require `session.role === "STUDENT"` for the matching `studentProfileId`; guardians are blocked with HTTP 403.
- **Replay Protection:** `submissionId` idempotency tracking prevents duplicate or replayed answer submissions from inflating mastery estimates.
- **Independent vs Assisted Mastery:** Provisional EWMA mastery updates weight independent attempts (`alpha = 0.22`) more strongly than assisted attempts (`alpha = 0.08`) and require independent performance plus subsequent retrieval checks before stronger mastery claims.

## 3. Retention, Deletion & Vault Boundaries

- Raw conversational text is **not** copied to Vault 2 or Vault 3; Vault 1 stores structured outcomes and compact session summary JSON, subject to user-initiated deletion requests (`DataGovernanceRequest`) and cascading resource deletion.
- Vault 2 (`MinimisedResearchOutcome`) remains empty (`0` rows) and research ingestion remains hard-disabled in Phase 3A.
- Zero models are trained on student conversations or AI-generated responses.
