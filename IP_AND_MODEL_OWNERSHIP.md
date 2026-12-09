# Studdzi Intellectual Property & Model Ownership

> **Legal Disclaimer:** This document sets out engineering and architectural ownership boundaries for Studdzi's proprietary intellectual property. It is pending review by qualified intellectual property and commercial legal counsel and is not a legal opinion.

## 1. Separation of Conversational AI and Proprietary Learning Intelligence

Studdzi separates two distinct intelligence layers so the business builds defensible, acquirable intellectual property independent of any third-party LLM vendor:

1. **Conversational AI Layer (`src/lib/ai/`):**
   - Accessed strictly through the provider-independent `AiProvider` interface.
   - Phase 1 uses `DeterministicMockAiProvider` (`deterministic-mock-v1`) with zero external API calls.
   - Future phases may connect multiple commercial or open-weight models behind this interface with zero-data-retention (ZDR) agreements, while remaining interchangeable at any time.
2. **Studdzi Learning Model & Teaching Intelligence (`src/modules/slm/`, `src/modules/teaching-intelligence/`, Vault 3):**
   - Proprietary, company-controlled decision intelligence responsible for pedagogical strategy selection, mastery estimation, outcome evaluation, model versioning, validation, and rollback.
   - Strictly isolated in **Vault 3** with **zero foreign keys or runtime dependencies on Vault 1 PII**.

## 2. Independent Deployability of the SLM

- `SlmSelectionInput` accepts only non-identifiable pedagogical state (`educationalStage`, `masteryLevel`, `misconceptionCount`, `sessionTurnIndex`, `availableStrategyKeys`).
- Because Vault 3 contains no personal student information, the future SLM service can be packaged, versioned, licensed, or deployed independently of any tenant's Vault 1 database.

## 3. Model Provenance, Versioning & Rollback

- Every SLM release is tracked in `ModelVersionMetadata` (`modelFamily`, `version`, `status`, `algorithmSpec`, `trainingDataProvenance`, `validationMetricsJson`, `safetyAuditPassed`, `rollbackTargetVersion`).
- Phase 1 active baseline: `slm-heuristic-0.1.0` (`trainingDataProvenance: "NONE — hand-authored pedagogical heuristics only"`).
- **No model training is performed in Phase 1.**
- Future model training will only ever consume legally approved, separately permissioned Vault 2 minimised research cohorts and synthetic pedagogical benchmarks—never raw student conversations, uploaded schoolwork, PII, or medical data.
- All third-party dependencies are audited in `THIRD_PARTY_LICENSES.md` to ensure permissive commercial licensing with no copyleft contamination of proprietary code.
