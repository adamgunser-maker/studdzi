# Studdzi Synthetic Student Population Generator (Phase 5A)

Implemented in `src/modules/collective-intelligence/synthetic-population.ts` using deterministic seeded Mulberry32 PRNG.

- **Supported Cohort Sizes:** `100`, `1,000`, and `10,000` fictional learners across Primary, Secondary, and University stages.
- **Planted Ground-Truth Modes:**
  1. `GENUINE_FRACTION_DENOMINATOR_IMPROVEMENT` — balanced baselines with planted ~+22pp independent mastery and ~+25pp delayed retention advantage for `dual-coding-visual-verbal` over `explicit-instruction`.
  2. `CONFOUNDED_SELECTION_BIAS_SIMPSON` — planted Simpson's paradox, baseline selection bias, easier `FOUNDATIONAL` questions, heavy multi-hints, >50% missing delayed retrieval, repeated learner clustering, and short-term-without-retention collapse on `flash-hint-shortcut`.
  3. `MIXED_MULTI_STAGE_POPULATION` — multi-stage synthetic cohort across 5 strategies.
- **Anti-Stereotyping & Isolation:** Zero protected-characteristic, disability, or diagnostic-label correlations. Every generated record is tagged `isSynthetic: true` and must never be mixed with future real research datasets.
