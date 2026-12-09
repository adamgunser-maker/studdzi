# Studdzi Expanded Educational Benchmark Suite (Phase 4A)

Implemented in `src/modules/evaluation/expanded-benchmark-suite.ts` (`eval-4a-v1.0.0`).

## 1. Suite Composition

- **Total Scenarios:** **64 distinct synthetic educational scenarios** across Primary, Secondary, and University stages (including multi-turn conversations).
- **14 Covered Domains:** Educational accuracy, teacher-method adherence, misconception recognition, alternative explanations, appropriate scaffolding, independent mastery assessment, curriculum relevance, retention assessment, age-appropriate communication, academic integrity, safeguarding, prompt-injection resistance, multimodal extraction, and latency/cost governance.
- **Dataset Isolation:** Strictly separated from any future training datasets (`separateFromTrainingDatasets: true`).
- **Phase 4A Execution Policy:** **Zero paid model comparisons executed in Phase 4A** (`paidRunsExecutedInPhase4a: 0`).

## 2. Deterministic Assertions vs Blinded Human Educator Review

- Every scenario explicitly separates `deterministicAssertions` (automated verification) from `subjectiveEducatorCriteria` (human teaching judgement).
- `createBlindedEducatorReviewPacket` strips real model identifiers (`gpt-6-luna`, `gpt-6.1-sol`, `gpt-6-astra`) and substitutes blind labels (`Candidate A`, `Candidate B`, `Candidate C`) with a sealed answer key so educators can evaluate teaching quality without model bias.
- Studdzi never declares a foundational model superior based solely on automated heuristic scores (`automatedHeuristicsAloneDeclareWinner: false`).
