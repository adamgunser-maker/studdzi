# Studdzi Mastery and Knowledge Retention Methodology (Phase 4A)

Implemented in `src/modules/student-intelligence/mastery-retention.ts` with configurable thresholds (`MASTERY_RETENTION_CONFIG`).

## 1. Seven Distinct Learning States

1. `NOT_ASSESSED` — No observed evidence yet.
2. `INTRODUCED` — First practice attempt recorded.
3. `DEVELOPING` — Multiple attempts with errors or method gaps remaining.
4. `DEMONSTRATED_WITH_ASSISTANCE` — Answered correctly after hints/scaffolding (**never** promoted to independent mastery).
5. `DEMONSTRATED_INDEPENDENTLY` — Answered correctly and followed required class method with zero hints.
6. `REVIEW_RECOMMENDED` — Previously demonstrated independently, but elapsed time past `nextRetrievalDueAt` increased `retentionUncertainty` above `0.45`.
7. `RETAINED_OVER_TIME` — Confirmed via an independent delayed retrieval check (>= 2 days after prior recall, >= 2 independent correct attempts, mastery >= 0.78).

## 2. Conservative Spaced Repetition & Documented Assumptions

- **Never Erases Past Mastery:** Elapsed time increases `retentionUncertainty` (+0.06/day past due) and recommends a fresh retrieval check rather than resetting `masteryLevel` to zero.
- **Asymmetric Evidence Weights:** Independent attempts use EWMA `alpha = 0.28`; assisted attempts use `alpha = 0.08` with effective score capped at `0.65`.
- **Retrieval Schedule:** 2 days after first independent mastery, 5 days after second, 10 days once `RETAINED_OVER_TIME`.
- **Assumptions:** Thresholds are transparent engineering defaults awaiting calibration against educator-reviewed empirical cohorts in future phases.
