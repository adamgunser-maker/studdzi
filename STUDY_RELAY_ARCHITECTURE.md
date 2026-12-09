# Studdzi Adaptive Study Relay Architecture (Phase 4A)

Implemented in `src/modules/tutor/study-relay-engine.ts` (`StudyRelay` & `StrategyDecisionLog` tables in Vault 1).

## 1. Ten-Step Purposeful Relay Loop

1. Select an appropriate learning objective (via longitudinal profile & dynamic planner).
2. Assess current understanding & retention uncertainty.
3. Select a teaching strategy via `SLM v0.4.0` and log the decision.
4. Deliver a concise explanation, worked example, or practice item aligned to teacher methods.
5. Evaluate student answer and working (7-state deterministic/rubric evaluator).
6. Adapt teaching strategy when an approach does not resolve a misconception.
7. Test independent understanding on a fresh unassisted question.
8. Generate a 9-part structured relay review (studied, independent demonstrations, assistance required, misconceptions, strategies attempted, improvement evidence, remaining uncertainty, next steps, future retrieval check) + optional age-appropriate student feedback (`madeSense`, `wantAnotherExample`, `difficultyFeel`, separate `selfConfidence`).
9. Update the private Vault 1 learning profile (`MasteryEstimate`, `LearningOutcome`).
10. Recommend the next relay via the Dynamic Assessment Preparation Planner.

## 2. Healthy Study Boundaries

- Short, flexible default relay targets (15 min Primary, 25 min Secondary/University).
- Zero compulsive streaks, guilt mechanics, or rewards for excessive study time; students can pause or finish at any time.
