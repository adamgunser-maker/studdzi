# Studdzi Complete 7-Day Simulated NZ Year 7 Student Journey (Phase 4B)

Implemented deterministically in `src/modules/evaluation/phase4b-validation-engine.ts` (`runCompleteSevenDayNzYear7Journey` and `runContrastingStudentJourneys`) with an interactive walkthrough at `/demo`.

> **Honest Scope Disclosure:** This is a reproducible synthetic simulation validating Studdzi's adaptive mechanics and evidence tracking. Simulated improvements do **not** constitute empirical proof of real-world student learning gains.

## 1. Fictional Student & Booklet
- **Student:** Tama Kauri (Synthetic NZ Year 7)
- **Booklet:** *Aotearoa Year 7 Term 4 Mathematics Revision Booklet (Fictional)* — 6 topics (Decimals, Percentages, Fractions, Ratios, Cartesian Coordinates, Multi-Step Word Problems) with explicit teacher-required methods (Ms. Aroha).

## 2. Day-by-Day Progression (Controlled Timestamps)
| Day | Phase | Execution Mode | Verified Outcome |
| --- | --- | --- | --- |
| Day 1 | Classroom understanding | Deterministic | Extracted 6 topics + teacher methods, established curriculum scope & initial plan. |
| Day 2 | Baseline understanding | Deterministic | Established provisional Vault 1 profile (no diagnostic labels or permanent learning styles). |
| Day 3 | Teaching adaptation | Deterministic + Live `gpt-6-luna` sample | Misconception + `UNCLEAR` feedback triggered strategy switch (`explicit-instruction` -> `worked-example-scaffolding`) preserving Common Denominator Table; assisted success stayed `DEMONSTRATED_WITH_ASSISTANCE`. |
| Day 4 | Personalised preparation | Deterministic | Planner prioritised Fractions & Word Problems and skipped re-teaching freshly independent Decimals & Coordinates. |
| Day 5 | Retention & retrieval | Deterministic | Fractions reached `DEMONSTRATED_INDEPENDENTLY`; Percentages remained `DEMONSTRATED_WITH_ASSISTANCE`; Decimals passed delayed retrieval -> `RETAINED_OVER_TIME`. |
| Day 6 | Practice assessment | Deterministic | Ratios reached independent mastery; Word Problems stayed developing; final plan narrowed to Word Problems & Percentages. |
| Day 7 | Final preparation & summary | Deterministic + Live `gpt-6.1-sol` sample | Fractions reached `RETAINED_OVER_TIME`; final summary explicitly separated retained mastery, independent demonstrations, assisted-only topics (Percentages), and unresolved uncertainty (Word Problems). |

## 3. Contrasting Fictional Students (Same Booklet)
- **Aria Patel:** Strong on Decimals & Fractions (skipped); observed x/y reversal + unclear feedback on Coordinates -> top recommendation `Cartesian Coordinates`, switched strategy to `worked-example-scaffolding`.
- **Noah Wiremu:** Strong on Coordinates & Ratios (skipped); 7-day recall gap on Decimals + 10%+5% errors on Percentages -> top recommendation `Percentages of Amounts`, retrieval check scheduled on Decimals, strategy `explicit-instruction`.
- All differences are grounded strictly in observed practice evidence — zero stereotypes, diagnoses, or personality classifications.
