# Studdzi Research Signal Schema (`research-signal-v1.0.0`)

Implemented in `src/modules/collective-intelligence/research-signal-schema.ts`.

## 1. Allowed Educationally Relevant Signals
- `educationalStage`, `subjectCode`, `standardisedObjectiveCode`, `misconceptionCategory`
- `teachingStrategyKey`, `teachingStrategyVersion`, `priorMasteryState`, `baselineMasteryBand`
- `questionDifficultyBand`, `assistanceLevel`, `hintProgressionCount`
- `independentOutcome`, `assistedOutcome`, `delayedRetrievalOutcome`, `attemptsRequired`
- `elapsedTimeCategory`, `assessmentProximityCategory`, `strategyChangedDuringRelay`, `relayCompleted`
- `structuredExplanationClarity`, `selfReportedConfidenceBand` (strictly separate from demonstrated understanding)
- `curriculumMethodCompatible`, `protocolVersion`, `dataQualityFlag`, `isSynthetic: true` (Phase 5A guard)

## 2. Strictly Excluded Fields & Residual Re-Identification Risk
- Rejects names, emails, phone numbers, exact dates of birth, school names, exact locations, raw conversations, uploaded worksheets, teacher identities, diagnostic/medical labels, free-text disclosures, and unapproved persistent cross-research student IDs (`FORBIDDEN_PII_KEYS` + `.strict()`).
- **Pseudonymised is NOT Anonymous:** Rare combinations of stage + subject + misconception + assessment proximity carry residual re-identification risk and require an independent Privacy Impact Assessment before any real-world ingestion.
