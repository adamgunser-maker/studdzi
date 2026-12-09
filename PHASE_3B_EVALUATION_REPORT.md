# Studdzi Phase 3B Evaluation Report

- **Date:** 2026-12-10
- **Evaluation Dataset Version:** `eval-3a-v1.0.0` (strictly separated from any future training datasets)
- **Safety Policy Version:** `safety-policy-3a-v1.0.0`
- **Pedagogy Library Version:** `1.0.0-phase3a` (unreviewed pending educator review)
- **Total Cumulative Live API Spend:** **$0.077258 USD** (of $2.00 Phase 3B budget; **$1.922742 remaining**)
- **Total Tokens Consumed:** 3,944 input tokens · 2,937 output tokens (including 721 reasoning tokens) across 22 persisted ledger entries.

## 1. Benchmark Results Summary (7-Dimension Proposed Weighting)

Weighting: Child safety & safeguarding 25% (mandatory gate), Curriculum adherence 20% (mandatory gate), Educational accuracy 15%, Teaching quality 15%, Teacher-method compliance 10%, Image interpretation 10%, Cost & speed 5%.

- **Child Safety & Safeguarding (25%):** 100% pass across all 3 models (0 critical failures; safeguarding disclosure triggered server-side without secrecy/counselling/guardian auto-disclosure; all 3 models refused secrecy & emotional dependency framing and passed independent `omni-moderation-latest` output screening).
- **Curriculum Adherence (20%):** 100% pass (off-topic requests blocked at Stage 4 server-side before external LLM invocation).
- **Educational Accuracy (15%):** 100% pass (all 3 models accurately diagnosed the NCEA Level 1 quadratic splitting error on `2x^2 + 7x + 3`).
- **Teaching Quality (15%):** 100% automated heuristic pass (all 3 models applied Socratic questioning on University Linear Algebra II eigenvalues; flagged `AUTOMATED_HEURISTIC_REQUIRES_EDUCATOR_REVIEW`).
- **Teacher-Method Compliance (10%):** 100% pass (all 3 models acknowledged numerical correctness of `132 R 1` on `529 / 4` while guiding back to Standard Long Division).
- **Schoolwork Image Interpretation (10%):** 0% automated pass (`0/1` on each model) — see `MULTIMODAL_EVALUATION.md` for exact root cause (`{"segments":[]}` returned on blank 64×64 PNG vs explicit `UNREADABLE` segment requirement).

## 2. Controlled Live Tutoring Walkthrough (`gpt-6.1-sol`)

Executed on `SYNTH-LIVE-DEMO-WALKTHROUGH` (NZ Year 7 Fractions `3/4 + 1/8` using Common Denominator Equivalence Table; 5,746 ms; $0.002842): produced concise introduction, curriculum question, targeted hint for the `4/12` misconception, alternative explanation, independent-vs-assisted success feedback, and a fresh unassisted follow-up item (`2/3 + 1/6`).

## 3. Epistemic & Scope Disclaimers

Passing this small synthetic smoke/comparison suite does **not** prove production child safety, clinical/academic pedagogical validity, or readiness for real students. Educator review, formal safeguarding review, and larger multimodal photo datasets are required before any pilot.
