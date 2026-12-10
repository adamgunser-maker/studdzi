# Studdzi Scientific Research Methodology (Phase 5A)

Implemented in `src/modules/collective-intelligence/research-engine.ts`.

## 1. Versioned Research Protocol Registry
Every study protocol (`DEFAULT_SYNTHETIC_PROTOCOLS` + `ResearchProtocolRecord` in Vault 3) specifies all 15 required elements: research question, hypothesis, eligible population, strategies compared, primary outcome, secondary outcomes, minimum meaningful effect (`>= 8pp`), sample-size assumptions, comparison methodology, potential confounders, missing-data handling, stopping criteria, safety constraints, analysis plan, and approval status (`SYNTHETIC_SANDBOX_ONLY`).

## 2. Foundational Statistics & Misleading Pattern Detection
- Computes sample sizes, independent mastery rates with 95% Wilson CIs, assisted-only rates, delayed retention rates, missing-data rates, risk difference, Cohen's `h`, and Bonferroni-adjusted alpha (`0.05 / k`), explicitly separating statistical significance from educational importance.
- **11-Factor Confounder Audit:** Detects selection bias / baseline mastery imbalance, unequal question difficulty, assisted-as-independent inflation, small sample size, missing delayed retrieval, survivorship bias, Simpson's paradox reversal across baseline strata, repeated learner clustering, novelty effects, and short-term gain without long-term retention — automatically blocking confounded patterns from recommendation.
- Any future real-student controlled experimentation requires independent ethical, educational, privacy, and safeguarding approval.
