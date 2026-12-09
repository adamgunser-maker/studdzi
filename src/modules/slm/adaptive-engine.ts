import type { EducationalStage, MasteryLearningState } from "@prisma/client";
import { getPedagogyStrategyByKey } from "@/modules/teaching-intelligence/pedagogy-library";

/**
 * MODULE: Adaptive Studdzi Learning Model (SLM v0.4.0 — Vault 3)
 * ============================================================================
 * Explicitly a deterministic, explainable adaptive teaching-strategy decision
 * engine — NOT a trained proprietary neural network (`isTrainedNeuralNetwork: false`).
 *
 * Key Phase 4A Capabilities:
 * - Adapts teaching strategy when a previous approach failed to resolve a
 *   misconception or improve performance (e.g. verbal/explicit explanation ->
 *   dual coding visual-verbal or worked example or guided practice, while
 *   strictly preserving the teacher's required method).
 * - Controlled exploration of alternative educational strategies in synthetic
 *   testing without overriding safety or curriculum constraints.
 * - Explicitly avoids causal overclaiming (`causalClaimDisclaimer`): never
 *   assumes a strategy caused improvement merely because a student answered
 *   correctly afterwards.
 * - Strictly PII-free, provider-independent, non-diagnostic.
 */

export interface PriorStrategyAttempt {
  strategyKey: string;
  improved: boolean;
}

export interface AdaptiveSlmInput {
  educationalStage: EducationalStage;
  objectiveTitle: string;
  hasRequiredTeacherMethod: boolean;
  masteryLevel: number;
  learningState: MasteryLearningState;
  retentionUncertainty: number;
  recentMisconceptionCount: number;
  independentCorrectCount: number;
  assistedCorrectCount: number;
  previousHintsRequired: number;
  priorAttempts: PriorStrategyAttempt[];
  daysUntilAssessment: number | null;
  availableStudyMinutes: number;
  studentFeedback?: "TOO_HARD" | "JUST_RIGHT" | "TOO_EASY" | "UNCLEAR" | null;
  action:
    | "START"
    | "ANSWER"
    | "HINT"
    | "EXPLAIN_ANOTHER_WAY"
    | "WORKED_EXAMPLE"
    | "PRACTICE_QUESTION"
    | "RETRIEVAL_CHECK"
    | "END_REVIEW";
  lastAnswerVerdict?:
    | "CORRECT"
    | "PARTIALLY_CORRECT"
    | "INCORRECT"
    | "CORRECT_WITH_WRONG_WORKING"
    | "PROHIBITED_METHOD"
    | "AMBIGUOUS"
    | "UNABLE_TO_EVALUATE";
  allowControlledExploration?: boolean;
  explorationSeed?: number;
}

export interface AdaptiveSlmDecision {
  slmVersion: "slm-adaptive-deterministic-0.4.0";
  isTrainedNeuralNetwork: false;
  strategyKey: string;
  strategyName: string;
  strategyVersion: string;
  rationale: string;
  decisionConfidence: number;
  wasExploratory: boolean;
  switchedFromFailedStrategy: string | null;
  causalClaimDisclaimer: string;
  inputFeaturesRecorded: Record<string, unknown>;
}

const ADAPTIVE_FALLBACK_LADDER: readonly string[] = [
  "explicit-instruction",
  "worked-example-scaffolding",
  "dual-coding-visual-verbal",
  "guided-practice",
  "graduated-scaffolding",
  "socratic-guided-inquiry",
];

export function selectAdaptiveTeachingStrategy(
  input: AdaptiveSlmInput
): AdaptiveSlmDecision {
  const failedKeys = new Set(
    input.priorAttempts.filter((a) => !a.improved).map((a) => a.strategyKey)
  );
  const lastAttempt = input.priorAttempts[input.priorAttempts.length - 1] ?? null;

  let strategyKey = "guided-practice";
  let rationale =
    "Guided practice balances active student working with immediate method feedback.";
  let decisionConfidence = 0.78;
  let wasExploratory = false;
  let switchedFromFailedStrategy: string | null = null;

  if (input.action === "END_REVIEW") {
    strategyKey = "metacognitive-reflection";
    rationale =
      "Concluding the relay with brief metacognitive reflection to reinforce key checks.";
    decisionConfidence = 0.9;
  } else if (
    input.action === "RETRIEVAL_CHECK" ||
    input.learningState === "REVIEW_RECOMMENDED"
  ) {
    strategyKey = "spaced-retrieval-check";
    rationale =
      "Retention uncertainty or scheduled review indicates a fresh unassisted retrieval check.";
    decisionConfidence = 0.88;
  } else if (input.action === "HINT") {
    strategyKey = "graduated-scaffolding";
    rationale =
      "Learner requested a hint; graduated scaffolding supplies the lightest helpful cue.";
    decisionConfidence = 0.86;
  } else if (input.action === "WORKED_EXAMPLE") {
    strategyKey = "worked-example-scaffolding";
    rationale =
      "Learner requested a worked example aligned to the teacher's required method.";
    decisionConfidence = 0.86;
  } else if (
    input.action === "EXPLAIN_ANOTHER_WAY" ||
    input.studentFeedback === "UNCLEAR" ||
    (lastAttempt && !lastAttempt.improved && input.lastAnswerVerdict !== "CORRECT")
  ) {
    // Strategy adaptation: move to a different pedagogical representation when
    // the previous approach did not resolve the misconception!
    switchedFromFailedStrategy = lastAttempt?.strategyKey ?? null;
    const nextUntried = ADAPTIVE_FALLBACK_LADDER.find(
      (k) =>
        !failedKeys.has(k) &&
        k !== switchedFromFailedStrategy &&
        !(input.educationalStage === "PRIMARY" && k === "socratic-guided-inquiry")
    );
    strategyKey = nextUntried ?? "dual-coding-visual-verbal";
    rationale = switchedFromFailedStrategy
      ? `Previous approach (${switchedFromFailedStrategy}) did not yet resolve the error; switching to ${strategyKey} while keeping the teacher's required method.`
      : `Alternative explanation requested; switching to ${strategyKey} to present the concept clearly without contradicting class methods.`;
    decisionConfidence = 0.84;
  } else if (
    input.lastAnswerVerdict === "INCORRECT" ||
    input.lastAnswerVerdict === "PARTIALLY_CORRECT" ||
    input.lastAnswerVerdict === "CORRECT_WITH_WRONG_WORKING" ||
    input.lastAnswerVerdict === "PROHIBITED_METHOD"
  ) {
    strategyKey = "targeted-corrective-feedback";
    rationale =
      "Targeted corrective feedback addresses the exact error or method mismatch before a retry.";
    decisionConfidence = 0.85;
  } else if (
    input.learningState === "DEMONSTRATED_WITH_ASSISTANCE" ||
    (input.lastAnswerVerdict === "CORRECT" && input.previousHintsRequired > 0)
  ) {
    strategyKey = "independent-practice";
    rationale =
      "Understanding was demonstrated with assistance; testing independent mastery on a fresh item without hints.";
    decisionConfidence = 0.89;
  } else if (
    input.learningState === "DEMONSTRATED_INDEPENDENTLY" &&
    input.daysUntilAssessment !== null &&
    input.daysUntilAssessment <= 5
  ) {
    strategyKey = "interleaved-practice";
    rationale =
      "Topic already demonstrated independently with assessment within 5 days; interleaving builds method discrimination.";
    decisionConfidence = 0.82;
  } else if (input.action === "START") {
    if (input.masteryLevel < 0.45 && input.hasRequiredTeacherMethod) {
      strategyKey = "explicit-instruction";
      rationale =
        "Early mastery band with explicit class method; beginning with clear explicit instruction.";
      decisionConfidence = 0.82;
    } else {
      strategyKey = "formative-diagnostic-check";
      rationale =
        "Starting relay with a brief diagnostic check to calibrate support without over-explaining.";
      decisionConfidence = 0.8;
    }
  } else if (input.action === "PRACTICE_QUESTION") {
    strategyKey = "independent-practice";
    rationale =
      "Fresh unassisted practice item to evaluate independent mastery.";
    decisionConfidence = 0.86;
  }

  // Optional controlled exploration in synthetic testing only (never overrides safety/curriculum)
  if (
    input.allowControlledExploration &&
    input.action === "START" &&
    typeof input.explorationSeed === "number" &&
    input.explorationSeed % 5 === 0
  ) {
    const alt =
      strategyKey === "explicit-instruction"
        ? "dual-coding-visual-verbal"
        : "worked-example-scaffolding";
    if (!failedKeys.has(alt)) {
      strategyKey = alt;
      wasExploratory = true;
      decisionConfidence = 0.65;
      rationale = `Controlled synthetic exploration selected ${alt} to measure comparative learning outcomes within approved scope.`;
    }
  }

  const spec = getPedagogyStrategyByKey(strategyKey);

  return {
    slmVersion: "slm-adaptive-deterministic-0.4.0",
    isTrainedNeuralNetwork: false,
    strategyKey,
    strategyName: spec?.name ?? strategyKey,
    strategyVersion: spec?.version ?? "1.0.0-phase3a",
    rationale,
    decisionConfidence,
    wasExploratory,
    switchedFromFailedStrategy,
    causalClaimDisclaimer:
      "Observed improvement following a strategy is correlational evidence, not proof that the strategy alone caused the outcome.",
    inputFeaturesRecorded: {
      educationalStage: input.educationalStage,
      learningState: input.learningState,
      masteryLevel: input.masteryLevel,
      retentionUncertainty: input.retentionUncertainty,
      recentMisconceptionCount: input.recentMisconceptionCount,
      independentCorrectCount: input.independentCorrectCount,
      assistedCorrectCount: input.assistedCorrectCount,
      previousHintsRequired: input.previousHintsRequired,
      failedStrategiesCount: failedKeys.size,
      daysUntilAssessment: input.daysUntilAssessment,
      availableStudyMinutes: input.availableStudyMinutes,
      action: input.action,
      lastAnswerVerdict: input.lastAnswerVerdict ?? null,
    },
  };
}
