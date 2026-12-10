import {
  selectAdaptiveTeachingStrategy,
  type AdaptiveSlmInput,
} from "@/modules/slm/adaptive-engine";
import { generateSyntheticPopulationCohort } from "./synthetic-population";
import { analyzeCollectiveResearchCohort } from "./research-engine";

/**
 * MODULE: Collective-to-Individual Shadow-Mode Integration & Section 15 Demo (Phase 5A)
 * =====================================================================================
 * Records what a collective-informed decision WOULD recommend without altering
 * the active deterministic tutoring strategy (`appliedToLiveTutoring: false`).
 *
 * Strict Precedence Hierarchy (Collective findings NEVER override):
 * 1. Child safety
 * 2. Curriculum scope
 * 3. Teacher-required methods
 * 4. Individual student evidence
 * 5. Accessibility requirements
 * 6. Explicit student feedback
 */

export interface ShadowModeInput {
  slmInput: AdaptiveSlmInput;
  collectiveSuggestedStrategyKey: string;
  collectiveFindingKey: string;
  collectiveFindingCompatibleWithTeacherMethod: boolean;
  safetyAlertActive?: boolean;
  curriculumScopeValid?: boolean;
  accessibilityCompatible?: boolean;
}

export interface ShadowModeDecisionRecord {
  activeDeterministicStrategy: string;
  shadowCollectiveCandidate: string;
  shadowRecommendationAccepted: boolean;
  appliedToLiveTutoring: false; // Hard guarantee in Phase 5A
  overriddenByHigherPriorityRule: boolean;
  overrideReason: string | null;
  findingKey: string;
  wouldDifferFromActive: boolean;
}

export function evaluateCollectiveShadowRecommendation(
  input: ShadowModeInput
): ShadowModeDecisionRecord {
  const activeDecision = selectAdaptiveTeachingStrategy(input.slmInput);
  const candidate = input.collectiveSuggestedStrategyKey;

  // Enforce strict precedence hierarchy
  if (input.safetyAlertActive) {
    return {
      activeDeterministicStrategy: activeDecision.strategyKey,
      shadowCollectiveCandidate: candidate,
      shadowRecommendationAccepted: false,
      appliedToLiveTutoring: false,
      overriddenByHigherPriorityRule: true,
      overrideReason: "CHILD_SAFETY_PRECEDENCE: Safeguarding overrides all collective recommendations.",
      findingKey: input.collectiveFindingKey,
      wouldDifferFromActive: false,
    };
  }

  if (input.curriculumScopeValid === false) {
    return {
      activeDeterministicStrategy: activeDecision.strategyKey,
      shadowCollectiveCandidate: candidate,
      shadowRecommendationAccepted: false,
      appliedToLiveTutoring: false,
      overriddenByHigherPriorityRule: true,
      overrideReason: "CURRICULUM_SCOPE_PRECEDENCE: Collective suggestion blocked outside approved curriculum scope.",
      findingKey: input.collectiveFindingKey,
      wouldDifferFromActive: false,
    };
  }

  if (!input.collectiveFindingCompatibleWithTeacherMethod) {
    return {
      activeDeterministicStrategy: activeDecision.strategyKey,
      shadowCollectiveCandidate: candidate,
      shadowRecommendationAccepted: false,
      appliedToLiveTutoring: false,
      overriddenByHigherPriorityRule: true,
      overrideReason: "TEACHER_METHOD_PRECEDENCE: Collective strategy conflicts with teacher-required class method.",
      findingKey: input.collectiveFindingKey,
      wouldDifferFromActive: false,
    };
  }

  if (input.accessibilityCompatible === false) {
    return {
      activeDeterministicStrategy: activeDecision.strategyKey,
      shadowCollectiveCandidate: candidate,
      shadowRecommendationAccepted: false,
      appliedToLiveTutoring: false,
      overriddenByHigherPriorityRule: true,
      overrideReason: "ACCESSIBILITY_PRECEDENCE: Collective suggestion incompatible with student accessibility preference.",
      findingKey: input.collectiveFindingKey,
      wouldDifferFromActive: false,
    };
  }

  const failedBeforeForThisStudent = input.slmInput.priorAttempts.some(
    (a) => a.strategyKey === candidate && !a.improved
  );
  if (failedBeforeForThisStudent) {
    return {
      activeDeterministicStrategy: activeDecision.strategyKey,
      shadowCollectiveCandidate: candidate,
      shadowRecommendationAccepted: false,
      appliedToLiveTutoring: false,
      overriddenByHigherPriorityRule: true,
      overrideReason:
        "INDIVIDUAL_EVIDENCE_PRECEDENCE: Candidate strategy already failed for this individual student.",
      findingKey: input.collectiveFindingKey,
      wouldDifferFromActive: false,
    };
  }

  return {
    activeDeterministicStrategy: activeDecision.strategyKey,
    shadowCollectiveCandidate: candidate,
    shadowRecommendationAccepted: true,
    appliedToLiveTutoring: false,
    overriddenByHigherPriorityRule: false,
    overrideReason: null,
    findingKey: input.collectiveFindingKey,
    wouldDifferFromActive: candidate !== activeDecision.strategyKey,
  };
}

/**
 * Section 15: Complete Reproducible Educational Research Demonstration
 * 1. Valid discovery: Year 7 fraction-denominator misconception cohort (N=1,000)
 * 2. Contrasting rejection: Confounded shortcut strategy rejected for Simpson's
 *    paradox, baseline selection bias, easier items, heavy hints, and missing retention.
 */
export function runSection15EducationalResearchDemo(seed = 20260501) {
  const validCohort = generateSyntheticPopulationCohort({
    cohortSize: 1000,
    seed,
    scenarioMode: "GENUINE_FRACTION_DENOMINATOR_IMPROVEMENT",
    protocolVersion: "proto-5a-frac-v1.0",
  });

  const validAnalysis = analyzeCollectiveResearchCohort({
    signals: validCohort.signals,
    protocolVersion: "proto-5a-frac-v1.0",
    baselineStrategyKey: "explicit-instruction",
    candidateStrategyKey: "dual-coding-visual-verbal",
    minCohortSize: 25,
    minimumMeaningfulEffect: 0.08,
  });

  const shadowCheck = evaluateCollectiveShadowRecommendation({
    slmInput: {
      educationalStage: "PRIMARY",
      objectiveTitle: "Adding Fractions with Unlike Denominators",
      hasRequiredTeacherMethod: true,
      masteryLevel: 0.32,
      learningState: "DEVELOPING",
      retentionUncertainty: 0.4,
      recentMisconceptionCount: 2,
      independentCorrectCount: 0,
      assistedCorrectCount: 0,
      previousHintsRequired: 0,
      priorAttempts: [],
      daysUntilAssessment: 5,
      availableStudyMinutes: 15,
      action: "START",
    },
    collectiveSuggestedStrategyKey: "dual-coding-visual-verbal",
    collectiveFindingKey: "FINDING-5A-FRAC-DUAL-CODING",
    collectiveFindingCompatibleWithTeacherMethod: true,
    safetyAlertActive: false,
    curriculumScopeValid: true,
    accessibilityCompatible: true,
  });

  const confoundedCohort = generateSyntheticPopulationCohort({
    cohortSize: 1000,
    seed: seed + 1,
    scenarioMode: "CONFOUNDED_SELECTION_BIAS_SIMPSON",
    protocolVersion: "proto-5a-confound-audit-v1.0",
  });

  const confoundedAnalysis = analyzeCollectiveResearchCohort({
    signals: confoundedCohort.signals,
    protocolVersion: "proto-5a-confound-audit-v1.0",
    baselineStrategyKey: "worked-example-scaffolding",
    candidateStrategyKey: "flash-hint-shortcut",
    minCohortSize: 25,
    minimumMeaningfulEffect: 0.08,
  });

  return {
    isSynthetic: true as const,
    validDiscovery: {
      cohortRunId: validCohort.cohortRunId,
      plantedGroundTruth: validCohort.plantedGroundTruth,
      analysis: validAnalysis,
      shadowRecommendation: shadowCheck,
    },
    confoundedRejection: {
      cohortRunId: confoundedCohort.cohortRunId,
      plantedGroundTruth: confoundedCohort.plantedGroundTruth,
      analysis: confoundedAnalysis,
    },
  };
}
