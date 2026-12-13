import { describe, it, expect } from "vitest";
import { ModelDeploymentEligibility } from "@prisma/client";
import { runMultiSeedScientificValidation } from "@/modules/collective-intelligence/scientific-validation";
import {
  evaluateStatisticalSlmShadowDecision,
  loadVerifiedStatisticalModelArtifact,
} from "@/modules/slm/statistical-prototype";
import { assertModelEligibilityTransitionAllowed } from "@/modules/slm/model-registry";
import { runFourWayStrategyBenchmark } from "@/modules/evaluation/phase5b-strategy-benchmark";
import { buildAccessibleEducatorReviewExport } from "@/modules/evaluation/educator-review-export";
import { AuthorizationError } from "@/lib/auth/types";

describe("Phase 5B — Scientific Validation, Statistical SLM v0.5.0, Hard Constraints & 4-Way Benchmark (Unit)", () => {
  it("runs multi-seed scientific validation across 100, 1,000, and 10,000 learners with high confounding detection & low FPR", () => {
    const val = runMultiSeedScientificValidation({
      repetitions: 3,
      cohortSizes: [100, 1000, 10000],
    });
    expect(val.totalSimulatedCohorts).toBe(13 * 3 * 3);
    expect(val.aggregateMetrics.confoundingDetectionRate).toBeGreaterThanOrEqual(0.85);
    expect(val.aggregateMetrics.incorrectRecommendationRateAcrossConfounded).toBe(0);
    expect(val.aggregateMetrics.falsePositiveRateOnNullAndNegative).toBeLessThanOrEqual(0.08);
    expect(val.aggregateMetrics.statisticalPowerLargeAt1000Plus).toBeGreaterThanOrEqual(0.95);
    expect(val.aggregateMetrics.meanCi95CoverageUnconfounded).toBeGreaterThanOrEqual(0.8);
  });

  it("loads checksum-verified slm-statistical-prototype-0.5.0 and enforces all 7 hard constraints", () => {
    const { artifact, sha256 } = loadVerifiedStatisticalModelArtifact();
    expect(artifact.modelVersion).toBe("slm-statistical-prototype-0.5.0");
    expect(artifact.isTrainedExclusivelySynthetic).toBe(true);
    expect(sha256).toHaveLength(64);

    const baseCtx = {
      deploymentMode: "SHADOW_ONLY" as const,
      educationalStage: "PRIMARY" as const,
      objectiveCode: "OBJ-FRAC-ADD-UNLIKE",
      misconceptionCategory: "added-denominators-directly",
      masteryState: "DEVELOPING" as const,
      independentRate: 0.35,
      assistedRate: 0.55,
      previousStrategyFailed: false,
      previousClarityUnclear: false,
      hintRequirements: 1,
      retentionUncertainty: 0.3,
      assessmentProximity: "7_TO_14_DAYS" as const,
      teacherMethodCompatible: true,
      fallbackSlmInput: {
        educationalStage: "PRIMARY" as const,
        objectiveTitle: "Adding Fractions",
        hasRequiredTeacherMethod: true,
        masteryLevel: 0.35,
        learningState: "DEVELOPING" as const,
        retentionUncertainty: 0.3,
        recentMisconceptionCount: 2,
        independentCorrectCount: 1,
        assistedCorrectCount: 1,
        previousHintsRequired: 1,
        priorAttempts: [],
        daysUntilAssessment: 10,
        availableStudyMinutes: 15,
        action: "START" as const,
      },
    };

    // Normal shadow-mode inference
    const shadow = evaluateStatisticalSlmShadowDecision(baseCtx);
    expect(shadow.appliedToLiveTutoring).toBe(false);
    expect(shadow.postSelectionValidationPassed).toBe(true);
    expect(shadow.rankedCandidates.length).toBe(5);

    // Hard constraint 7: ACTIVE_TUTORING blocked with 403
    expect(() =>
      evaluateStatisticalSlmShadowDecision({
        ...baseCtx,
        deploymentMode: "ACTIVE_TUTORING",
      })
    ).toThrow(AuthorizationError);

    // Hard constraint 1: Child safety override
    const safetyRes = evaluateStatisticalSlmShadowDecision({
      ...baseCtx,
      safetyAlertActive: true,
    });
    expect(safetyRes.abstainedToDeterministic).toBe(true);
    expect(safetyRes.abstentionOrOverrideReason).toMatch(/CHILD_SAFETY/);

    // Hard constraints 3 & 5: Teacher-method & individual student failure exclusion
    const filtered = evaluateStatisticalSlmShadowDecision({
      ...baseCtx,
      incompatibleTeacherMethodStrategies: ["dual-coding-visual-verbal"],
      failedStrategiesForStudent: ["explicit-instruction"],
      lastUsedStrategyWithUnclearFeedback: "worked-example-scaffolding",
    });
    expect(filtered.eligibleStrategiesEvaluated).not.toContain("dual-coding-visual-verbal");
    expect(filtered.eligibleStrategiesEvaluated).not.toContain("explicit-instruction");
    expect(filtered.eligibleStrategiesEvaluated).not.toContain("worked-example-scaffolding");

    // Governance block: synthetic-trained model can NEVER reach pilot deployment
    expect(() =>
      assertModelEligibilityTransitionAllowed({
        isTrainedExclusivelySynthetic: true,
        nextEligibility: ModelDeploymentEligibility.APPROVED_FOR_CONTROLLED_PILOT,
        educatorAndSafetySignedOff: true,
      })
    ).toThrow(AuthorizationError);
  });

  it("runs honest 4-way strategy benchmark including deterministic-wins scenarios and preserves sealed educator packets", () => {
    const bench = runFourWayStrategyBenchmark();
    expect(bench.approaches).toHaveLength(4);
    const det = bench.approaches[2];
    const stat = bench.approaches[3];
    // Deterministic v0.4.0 outperforms Statistical v0.5.0 on explicit action / OOD cases
    expect(det.deterministicWinsSuiteAccuracy).toBeGreaterThan(
      stat.deterministicWinsSuiteAccuracy
    );

    const reviewExport = buildAccessibleEducatorReviewExport();
    expect(reviewExport.modelIdentitiesSealed).toBe(true);
    expect(reviewExport.humanFeedbackSimulated).toBe(false);
    expect(reviewExport.packets).toHaveLength(4);
  });
});
