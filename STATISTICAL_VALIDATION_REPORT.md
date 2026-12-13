# Studdzi Statistical Validation Report (Phase 5B Section 2)

Evaluated `src/modules/collective-intelligence/research-engine.ts` via `src/modules/collective-intelligence/scientific-validation.ts` across **117 independently seeded synthetic cohorts** (`13` predefined ground-truth scenarios × `3` cohort sizes `[100, 1,000, 10,000]` × `3` independent seeds).

## Measured Aggregate Results
| Metric | Measured Result |
| --- | --- |
| False-Positive Rate (Null, Negative & Multi-Hypothesis Null) | **3.7%** (`0.0370`) |
| Statistical Power — Genuine Large Effect (+20pp, N≥1,000) | **100.0%** (FNR `0.0%`) |
| Statistical Power — Genuine Small Effect (+10pp, N≥1,000) | **83.35%** (FNR `16.65%`) |
| Confounding Detection Rate (Selection Bias, Simpson's Paradox, Difficulty, Missing Retention, Clustering, Assisted-as-Independent, Short-Term-Only, Underpowered) | **97.22%** (`0.9722`) |
| Incorrect Recommendation Rate Across All Confounded Scenarios | **0.0%** (`0.0000`) |
| Appropriate Abstention Rate on Null/Negative Scenarios | **96.3%** (`0.9630`) |
| Unconfounded Effect-Size MAE | **0.0308** (3.08pp) |
| 95% Confidence Interval Coverage (Unconfounded) | **100.0%** |

> **Honest Limitation:** Recovering planted synthetic effects validates statistical and confounder-detection software behaviour only. It does **not** demonstrate discovery of genuine real-world educational findings.
