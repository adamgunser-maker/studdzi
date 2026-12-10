# Studdzi Collective Intelligence & Shadow-Mode Evaluation (Phase 5A)

Implemented in `src/modules/collective-intelligence/shadow-mode.ts` (`runSection15EducationalResearchDemo`).

## 1. Reproducible Section 15 Demonstration Outcomes (`N = 1,000` Synthetic Cohort)
- **Valid Discovery (`GENUINE_FRACTION_DENOMINATOR_IMPROVEMENT`):**
  - Identifies positive independent mastery and delayed retention advantage for `dual-coding-visual-verbal` over `explicit-instruction` with balanced baselines and 0 confounding warnings.
  - Stages provisional finding in `REQUIRES_EDUCATOR_REVIEW` (never auto-deployed).
  - Emits shadow-mode recommendation (`appliedToLiveTutoring: false`) comparing active `slm-adaptive-deterministic-0.4.0` vs collective-informed suggestion without changing tutoring.
- **Contrasting Rejection (`CONFOUNDED_SELECTION_BIAS_SIMPSON`):**
  - Automatically **REJECTS** `flash-hint-shortcut` (`recommendationBlocked: true`), flagging `SIMPSONS_PARADOX_REVERSAL`, `SELECTION_BIAS_BASELINE_IMBALANCE`, `UNEQUAL_QUESTION_DIFFICULTY`, `MISSING_DELAYED_RETRIEVAL`, `REPEATED_LEARNER_CLUSTERING`, and `SHORT_TERM_WITHOUT_LONG_TERM_RETENTION`.

## 2. Strict Precedence Hierarchy
Collective recommendations **never** override (1) child safety, (2) curriculum scope, (3) teacher-required methods, (4) individual student evidence, (5) accessibility requirements, or (6) explicit student feedback.
