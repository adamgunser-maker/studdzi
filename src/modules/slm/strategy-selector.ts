import type { EducationalStage } from "@prisma/client";
import { getPedagogyStrategyByKey } from "@/modules/teaching-intelligence/pedagogy-library";

/**
 * MODULE: Phase 3A Deterministic SLM Strategy Selection Engine (Vault 3)
 * ============================================================================
 * Strictly PII-free, non-diagnostic, transparent deterministic strategy
 * selector. Never assigns permanent learning-style categories or infers
 * medical/psychological conditions. No ML training occurs in Phase 3A.
 */

export interface ExtendedSlmStrategyInput {
  educationalStage: EducationalStage;
  masteryLevel: number; // 0..1
  recentMisconceptionCount: number;
  independentAccuracyRate: number | null; // 0..1 or null if no independent attempts yet
  previousHintsRequired: number;
  lastStrategyKey: string | null;
  lastStrategySucceeded: boolean | null;
  availableStudyMinutes: number;
  daysUntilAssessment: number | null;
  hasRequiredTeacherMethod: boolean;
  sessionAction:
    | "START"
    | "ANSWER"
    | "HINT"
    | "EXPLAIN_ANOTHER_WAY"
    | "WORKED_EXAMPLE"
    | "PRACTICE_QUESTION"
    | "END_REVIEW";
  lastAnswerOutcome?:
    | "CORRECT"
    | "PARTIALLY_CORRECT"
    | "INCORRECT"
    | "CORRECT_WITH_WRONG_WORKING"
    | "PROHIBITED_METHOD"
    | "AMBIGUOUS"
    | "UNABLE_TO_EVALUATE";
  studentFeedback?: "TOO_HARD" | "JUST_RIGHT" | "TOO_EASY" | "UNCLEAR" | null;
  prefersStructuredVisualLayout?: boolean;
}

export interface ExtendedSlmStrategyDecision {
  modelVersion: "slm-deterministic-0.3.0";
  selectedStrategyKey: string;
  selectedStrategyName: string;
  strategyVersion: string;
  rationale: string;
  inputFeaturesRecorded: Record<string, unknown>;
  isDeterministicBaseline: true;
  mlTrainingUsed: false;
}

export function selectPhase3aTeachingStrategy(
  input: ExtendedSlmStrategyInput
): ExtendedSlmStrategyDecision {
  let key = "guided-practice";
  let rationale =
    "Balanced guided practice supports steady progress within the approved curriculum scope.";

  if (input.sessionAction === "END_REVIEW") {
    key = "metacognitive-reflection";
    rationale =
      "Session wrap-up uses brief metacognitive reflection to consolidate key checks.";
  } else if (input.sessionAction === "HINT") {
    key = "graduated-scaffolding";
    rationale =
      "Learner requested a hint; graduated scaffolding provides the lightest helpful cue without giving away the answer.";
  } else if (input.sessionAction === "WORKED_EXAMPLE") {
    key = "worked-example-scaffolding";
    rationale =
      "Learner requested a worked example; annotated modelling reduces extraneous cognitive load.";
  } else if (input.sessionAction === "EXPLAIN_ANOTHER_WAY") {
    if (
      input.prefersStructuredVisualLayout &&
      input.lastStrategyKey !== "dual-coding-visual-verbal"
    ) {
      key = "dual-coding-visual-verbal";
      rationale =
        "Alternative explanation requested with structured layout preference; dual coding pairs concise text with a clear step layout.";
    } else if (
      input.educationalStage !== "PRIMARY" &&
      input.lastStrategyKey !== "socratic-guided-inquiry"
    ) {
      key = "socratic-guided-inquiry";
      rationale =
        "Alternative explanation requested; Socratic questioning reframes the concept through active reasoning.";
    } else {
      key = "worked-example-scaffolding";
      rationale =
        "Alternative explanation requested; presenting a concrete parallel worked example aligned to the teacher's method.";
    }
  } else if (input.sessionAction === "PRACTICE_QUESTION") {
    if (
      input.daysUntilAssessment !== null &&
      input.daysUntilAssessment <= 5 &&
      input.masteryLevel >= 0.7
    ) {
      key = "interleaved-practice";
      rationale =
        "Assessment is within 5 days with solid mastery; interleaved practice builds method discrimination.";
    } else {
      key = "independent-practice";
      rationale =
        "Independent practice tests unassisted accuracy and method compliance.";
    }
  } else if (
    input.lastAnswerOutcome === "INCORRECT" ||
    input.lastAnswerOutcome === "PARTIALLY_CORRECT" ||
    input.lastAnswerOutcome === "CORRECT_WITH_WRONG_WORKING" ||
    input.lastAnswerOutcome === "PROHIBITED_METHOD"
  ) {
    if (input.recentMisconceptionCount >= 2 || input.studentFeedback === "TOO_HARD") {
      key = "worked-example-scaffolding";
      rationale =
        "Repeated errors or high difficulty signal; stepping back to a clear worked example aligned to the required teacher method.";
    } else {
      key = "targeted-corrective-feedback";
      rationale =
        "Specific error or method mismatch detected; targeted corrective feedback addresses the exact step before a retry.";
    }
  } else if (input.sessionAction === "START") {
    if (input.masteryLevel < 0.45 && input.hasRequiredTeacherMethod) {
      key = "explicit-instruction";
      rationale =
        "Low initial mastery with an explicit teacher method; starting with concise explicit instruction.";
    } else if (input.masteryLevel >= 0.8) {
      key = "spaced-retrieval-check";
      rationale =
        "High estimated mastery; starting with a brief retrieval check to verify durable recall.";
    } else {
      key = "formative-diagnostic-check";
      rationale =
        "Moderate estimated mastery; starting with a quick diagnostic check to calibrate support.";
    }
  } else if (
    input.lastAnswerOutcome === "CORRECT" &&
    input.previousHintsRequired === 0
  ) {
    if (input.masteryLevel >= 0.78) {
      key = "spaced-retrieval-check";
      rationale =
        "Independent correct answer at high mastery; reinforcing with spaced retrieval.";
    } else {
      key = "independent-practice";
      rationale =
        "Independent correct answer; advancing to a fresh independent practice item.";
    }
  } else if (
    input.lastStrategySucceeded === false &&
    input.lastStrategyKey === "guided-practice"
  ) {
    key = "explicit-instruction";
    rationale =
      "Previous guided strategy was unsuccessful; switching to explicit instruction.";
  }

  const spec = getPedagogyStrategyByKey(key);

  return {
    modelVersion: "slm-deterministic-0.3.0",
    selectedStrategyKey: key,
    selectedStrategyName: spec?.name ?? key,
    strategyVersion: spec?.version ?? "1.0.0-phase3a",
    rationale,
    inputFeaturesRecorded: {
      educationalStage: input.educationalStage,
      masteryBand:
        input.masteryLevel < 0.45
          ? "EARLY"
          : input.masteryLevel < 0.75
            ? "DEVELOPING"
            : "CONSOLIDATING",
      recentMisconceptionCount: input.recentMisconceptionCount,
      previousHintsRequired: input.previousHintsRequired,
      daysUntilAssessment: input.daysUntilAssessment,
      availableStudyMinutes: input.availableStudyMinutes,
      sessionAction: input.sessionAction,
      lastAnswerOutcome: input.lastAnswerOutcome ?? null,
    },
    isDeterministicBaseline: true,
    mlTrainingUsed: false,
  };
}
