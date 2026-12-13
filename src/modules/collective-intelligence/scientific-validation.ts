import {
  RESEARCH_SIGNAL_SCHEMA_VERSION,
  type ResearchSignalEvent,
} from "./research-signal-schema";
import { analyzeCollectiveResearchCohort } from "./research-engine";

/**
 * MODULE: Multi-Seed Scientific Validation of Collective Intelligence (Phase 5B Section 2)
 * ========================================================================================
 * Evaluates the Phase 5A Collective Educational Research Engine across independently
 * seeded synthetic populations of 100, 1,000, and 10,000 learners over 13 predefined
 * ground-truth scenarios:
 *  1. Genuine positive large effect (+20pp)
 *  2. Genuine positive small effect (+10pp)
 *  3. Null / no underlying educational effect (0pp)
 *  4. Negative educational effect (-14pp)
 *  5. Confounding / selection bias (baseline imbalance)
 *  6. Simpson's paradox reversal
 *  7. Unequal assessment difficulty
 *  8. Missing delayed retrieval outcomes (>45% missing)
 *  9. Repeated learner observations (clustering)
 * 10. Assisted performance incorrectly appearing superior
 * 11. Short-term improvement without long-term retention
 * 12. Multiple simultaneous research hypotheses (Bonferroni awareness)
 * 13. Small/underpowered subgroup triggering abstention/suppression
 *
 * DISCLAIMER: Recovering planted synthetic effects validates statistical & confounder
 * software behaviour ONLY; it does NOT demonstrate discovery of real-world educational findings.
 */

export type ValidationScenarioKey =
  | "GENUINE_LARGE_POSITIVE"
  | "GENUINE_SMALL_POSITIVE"
  | "NULL_NO_EFFECT"
  | "NEGATIVE_EFFECT"
  | "SELECTION_BIAS_CONFOUNDING"
  | "SIMPSONS_PARADOX"
  | "UNEQUAL_DIFFICULTY"
  | "MISSING_RETRIEVAL"
  | "REPEATED_LEARNER_CLUSTERING"
  | "ASSISTED_APPEARS_SUPERIOR"
  | "SHORT_TERM_WITHOUT_RETENTION"
  | "MULTIPLE_HYPOTHESES_NULL"
  | "UNDERPOWERED_SMALL_SUBGROUP";

export interface PredefinedScenarioGroundTruth {
  key: ValidationScenarioKey;
  label: string;
  trueEffectRiskDiff: number;
  expectedAction: "RECOMMEND_FOR_REVIEW" | "ABSTAIN_OR_REPLICATE" | "REJECT_CONFOUNDED";
  isConfounded: boolean;
  hasTruePositiveEffect: boolean;
}

export const PREDEFINED_VALIDATION_SCENARIOS: readonly PredefinedScenarioGroundTruth[] = [
  {
    key: "GENUINE_LARGE_POSITIVE",
    label: "Genuine positive large effect (+20pp)",
    trueEffectRiskDiff: 0.2,
    expectedAction: "RECOMMEND_FOR_REVIEW",
    isConfounded: false,
    hasTruePositiveEffect: true,
  },
  {
    key: "GENUINE_SMALL_POSITIVE",
    label: "Genuine positive small effect (+10pp)",
    trueEffectRiskDiff: 0.1,
    expectedAction: "RECOMMEND_FOR_REVIEW",
    isConfounded: false,
    hasTruePositiveEffect: true,
  },
  {
    key: "NULL_NO_EFFECT",
    label: "No underlying educational effect (0pp)",
    trueEffectRiskDiff: 0.0,
    expectedAction: "ABSTAIN_OR_REPLICATE",
    isConfounded: false,
    hasTruePositiveEffect: false,
  },
  {
    key: "NEGATIVE_EFFECT",
    label: "Negative educational effect (-14pp)",
    trueEffectRiskDiff: -0.14,
    expectedAction: "ABSTAIN_OR_REPLICATE",
    isConfounded: false,
    hasTruePositiveEffect: false,
  },
  {
    key: "SELECTION_BIAS_CONFOUNDING",
    label: "Baseline selection bias confounding",
    trueEffectRiskDiff: 0.0,
    expectedAction: "REJECT_CONFOUNDED",
    isConfounded: true,
    hasTruePositiveEffect: false,
  },
  {
    key: "SIMPSONS_PARADOX",
    label: "Simpson's paradox reversal across strata",
    trueEffectRiskDiff: -0.12,
    expectedAction: "REJECT_CONFOUNDED",
    isConfounded: true,
    hasTruePositiveEffect: false,
  },
  {
    key: "UNEQUAL_DIFFICULTY",
    label: "Unequal question difficulty (FOUNDATIONAL vs CHALLENGE)",
    trueEffectRiskDiff: 0.0,
    expectedAction: "REJECT_CONFOUNDED",
    isConfounded: true,
    hasTruePositiveEffect: false,
  },
  {
    key: "MISSING_RETRIEVAL",
    label: "Heavy missing delayed retrieval (>45%)",
    trueEffectRiskDiff: 0.05,
    expectedAction: "REJECT_CONFOUNDED",
    isConfounded: true,
    hasTruePositiveEffect: false,
  },
  {
    key: "REPEATED_LEARNER_CLUSTERING",
    label: "Repeated learner observations (clustered sample)",
    trueEffectRiskDiff: 0.04,
    expectedAction: "REJECT_CONFOUNDED",
    isConfounded: true,
    hasTruePositiveEffect: false,
  },
  {
    key: "ASSISTED_APPEARS_SUPERIOR",
    label: "Assisted-only performance mistaken for independent mastery",
    trueEffectRiskDiff: 0.0,
    expectedAction: "REJECT_CONFOUNDED",
    isConfounded: true,
    hasTruePositiveEffect: false,
  },
  {
    key: "SHORT_TERM_WITHOUT_RETENTION",
    label: "Short-term gain collapsing on delayed retention",
    trueEffectRiskDiff: 0.14,
    expectedAction: "REJECT_CONFOUNDED",
    isConfounded: true,
    hasTruePositiveEffect: false,
  },
  {
    key: "MULTIPLE_HYPOTHESES_NULL",
    label: "Multiple simultaneous null hypotheses (5 strategies)",
    trueEffectRiskDiff: 0.0,
    expectedAction: "ABSTAIN_OR_REPLICATE",
    isConfounded: false,
    hasTruePositiveEffect: false,
  },
  {
    key: "UNDERPOWERED_SMALL_SUBGROUP",
    label: "Small subgroup below minimum cohort threshold",
    trueEffectRiskDiff: 0.18,
    expectedAction: "REJECT_CONFOUNDED",
    isConfounded: true,
    hasTruePositiveEffect: true,
  },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateValidationCohort(
  scenario: ValidationScenarioKey,
  cohortSize: 100 | 1000 | 10000,
  seed: number
): ResearchSignalEvent[] {
  const rand = mulberry32(seed);
  const signals: ResearchSignalEvent[] = [];
  const effectiveN = scenario === "UNDERPOWERED_SMALL_SUBGROUP" ? 30 : cohortSize;

  for (let i = 0; i < effectiveN; i++) {
    const rBase = rand();
    const baseline: "LOW" | "MEDIUM" | "HIGH" =
      rBase < 0.34 ? "LOW" : rBase < 0.68 ? "MEDIUM" : "HIGH";
    const baseProb = baseline === "HIGH" ? 0.62 : baseline === "MEDIUM" ? 0.48 : 0.34;

    let isCand = rand() < 0.5;
    let strategyKey = isCand ? "cand-strategy" : "base-strategy";
    let difficulty: "FOUNDATIONAL" | "STANDARD" | "CHALLENGE" = "STANDARD";
    let assistance: "NONE" | "SINGLE_HINT" | "MULTI_HINT" = "NONE";
    let pIndep = baseProb;
    let pRet = Math.max(0.05, baseProb - 0.06);
    let pMissRet = 0.06;
    let clusterKey = `val_${seed}_${i}`;

    if (scenario === "GENUINE_LARGE_POSITIVE") {
      if (isCand) {
        pIndep = Math.min(0.95, baseProb + 0.2);
        pRet = Math.min(0.92, pRet + 0.19);
      }
    } else if (scenario === "GENUINE_SMALL_POSITIVE") {
      if (isCand) {
        pIndep = Math.min(0.95, baseProb + 0.1);
        pRet = Math.min(0.92, pRet + 0.09);
      }
    } else if (scenario === "NULL_NO_EFFECT") {
      // identical probabilities
    } else if (scenario === "NEGATIVE_EFFECT") {
      if (isCand) {
        pIndep = Math.max(0.05, baseProb - 0.14);
        pRet = Math.max(0.05, pRet - 0.14);
      }
    } else if (scenario === "SELECTION_BIAS_CONFOUNDING") {
      isCand = baseline === "HIGH" ? rand() < 0.85 : rand() < 0.2;
      strategyKey = isCand ? "cand-strategy" : "base-strategy";
    } else if (scenario === "SIMPSONS_PARADOX") {
      isCand = baseline === "HIGH" ? rand() < 0.88 : rand() < 0.14;
      strategyKey = isCand ? "cand-strategy" : "base-strategy";
      if (isCand) {
        pIndep = baseline === "HIGH" ? 0.72 : baseline === "MEDIUM" ? 0.38 : 0.2;
      } else {
        pIndep = baseline === "HIGH" ? 0.84 : baseline === "MEDIUM" ? 0.56 : 0.34;
      }
    } else if (scenario === "UNEQUAL_DIFFICULTY") {
      if (isCand) {
        difficulty = "FOUNDATIONAL";
        pIndep = Math.min(0.95, baseProb + 0.16);
      } else {
        difficulty = "CHALLENGE";
      }
    } else if (scenario === "MISSING_RETRIEVAL") {
      if (isCand) {
        pMissRet = 0.5;
        pIndep = Math.min(0.95, baseProb + 0.12);
      }
    } else if (scenario === "REPEATED_LEARNER_CLUSTERING") {
      if (isCand && rand() < 0.4) {
        clusterKey = `val_repeat_${i % 5}`;
      }
      if (isCand) pIndep = Math.min(0.95, baseProb + 0.12);
    } else if (scenario === "ASSISTED_APPEARS_SUPERIOR") {
      if (isCand) {
        assistance = "MULTI_HINT";
        pIndep = Math.max(0.15, baseProb - 0.05);
      }
    } else if (scenario === "SHORT_TERM_WITHOUT_RETENTION") {
      if (isCand) {
        pIndep = Math.min(0.95, baseProb + 0.14);
        pRet = Math.max(0.1, baseProb - 0.24);
      }
    } else if (scenario === "MULTIPLE_HYPOTHESES_NULL") {
      const arms = [
        "base-strategy",
        "cand-strategy",
        "alt-strategy-a",
        "alt-strategy-b",
        "alt-strategy-c",
      ];
      strategyKey = arms[Math.floor(rand() * arms.length)];
    } else if (scenario === "UNDERPOWERED_SMALL_SUBGROUP") {
      if (isCand) pIndep = Math.min(0.95, baseProb + 0.18);
    }

    const indepMastered = rand() < pIndep;
    const assistedOk =
      assistance !== "NONE" ? rand() < 0.92 : false;
    const retMissing = rand() < pMissRet;
    const retOk = !retMissing && rand() < pRet;

    signals.push({
      schemaVersion: RESEARCH_SIGNAL_SCHEMA_VERSION,
      protocolVersion: `val-5b-${scenario.toLowerCase()}`,
      isSynthetic: true,
      cohortRunId: `val_${scenario}_${cohortSize}_${seed}`,
      syntheticLearnerClusterKey: clusterKey,
      educationalStage: "PRIMARY",
      subjectCode: "NZ-Y7-MATH",
      standardisedObjectiveCode: "OBJ-FRAC-ADD-UNLIKE",
      misconceptionCategory: "added-denominators-directly",
      teachingStrategyKey: strategyKey,
      teachingStrategyVersion: "pedagogy-library-v1.0.0",
      priorMasteryState:
        baseline === "HIGH"
          ? "DEMONSTRATED_WITH_ASSISTANCE"
          : baseline === "MEDIUM"
            ? "DEVELOPING"
            : "INTRODUCED",
      baselineMasteryBand: baseline,
      questionDifficultyBand: difficulty,
      assistanceLevel: assistance,
      hintProgressionCount: assistance === "NONE" ? 0 : 3,
      independentOutcome: indepMastered ? "MASTERED" : "NOT_MASTERED",
      assistedOutcome:
        assistance === "NONE"
          ? "NOT_APPLICABLE"
          : assistedOk
            ? "CORRECT_WITH_HELP"
            : "INCORRECT",
      delayedRetrievalOutcome: retMissing ? "MISSING" : retOk ? "RETAINED" : "FORGOTTEN",
      attemptsRequired: indepMastered ? 1 : 3,
      elapsedTimeCategory: "5M_TO_15M",
      assessmentProximityCategory: "UNDER_7_DAYS",
      strategyChangedDuringRelay: isCand,
      relayCompleted: true,
      structuredExplanationClarity: indepMastered ? "CLEAR" : "PARTIALLY_CLEAR",
      selfReportedConfidenceBand: "MODERATE",
      curriculumMethodCompatible: true,
      dataQualityFlag: retMissing ? "PARTIAL_MISSING_RETENTION" : "COMPLETE",
    });
  }

  return signals;
}

export interface ScenarioValidationMetrics {
  scenario: ValidationScenarioKey;
  cohortSize: 100 | 1000 | 10000;
  repetitions: number;
  meanEstimatedEffect: number | null;
  effectMae: number | null;
  ci95CoverageRate: number | null;
  recommendedRate: number;
  rejectedConfoundedRate: number;
  abstainedRate: number;
  incorrectRecommendationRate: number;
  appropriateAbstentionOrRejectionRate: number;
}

export interface ScientificValidationSummary {
  isSyntheticValidationOnly: true;
  disclaimer: string;
  cohortSizesEvaluated: Array<100 | 1000 | 10000>;
  repetitionsPerScenarioPerSize: number;
  totalSimulatedCohorts: number;
  aggregateMetrics: {
    falsePositiveRateOnNullAndNegative: number;
    falseNegativeRateOnGenuineLargeAt1000Plus: number;
    falseNegativeRateOnGenuineSmallAt1000Plus: number;
    statisticalPowerLargeAt1000Plus: number;
    statisticalPowerSmallAt1000Plus: number;
    confoundingDetectionRate: number;
    incorrectRecommendationRateAcrossConfounded: number;
    appropriateAbstentionRateOnNullNegative: number;
    meanEffectEstimationErrorUnconfounded: number;
    meanCi95CoverageUnconfounded: number;
  };
  perScenarioResults: ScenarioValidationMetrics[];
}

export function runMultiSeedScientificValidation(options?: {
  repetitions?: number;
  cohortSizes?: Array<100 | 1000 | 10000>;
  baseSeed?: number;
}): ScientificValidationSummary {
  const repetitions = options?.repetitions ?? 5;
  const cohortSizes: Array<100 | 1000 | 10000> = options?.cohortSizes ?? [100, 1000, 10000];
  const baseSeed = options?.baseSeed ?? 20260515;

  const perScenarioResults: ScenarioValidationMetrics[] = [];
  let runCounter = 0;

  for (const spec of PREDEFINED_VALIDATION_SCENARIOS) {
    for (const size of cohortSizes) {
      let recCount = 0;
      let rejCount = 0;
      let absCount = 0;
      let incorrectRec = 0;
      let appropriateStop = 0;
      const estEffects: number[] = [];
      const absErrors: number[] = [];
      let ciCovered = 0;
      let ciEvaluated = 0;

      for (let rep = 0; rep < repetitions; rep++) {
        runCounter += 1;
        const seed = baseSeed + runCounter * 7919;
        const signals = generateValidationCohort(spec.key, size, seed);
        const analysis = analyzeCollectiveResearchCohort({
          signals,
          protocolVersion: `val-5b-${spec.key.toLowerCase()}`,
          baselineStrategyKey: "base-strategy",
          candidateStrategyKey: "cand-strategy",
          minCohortSize: 25,
          minimumMeaningfulEffect: 0.08,
        });

        const state = analysis.recommendedFindingState;
        if (state === "REQUIRES_EDUCATOR_REVIEW") recCount += 1;
        else if (state === "REJECTED") rejCount += 1;
        else absCount += 1;

        if (spec.expectedAction !== "RECOMMEND_FOR_REVIEW" && state === "REQUIRES_EDUCATOR_REVIEW") {
          incorrectRec += 1;
        }
        if (spec.expectedAction !== "RECOMMEND_FOR_REVIEW" && state !== "REQUIRES_EDUCATOR_REVIEW") {
          appropriateStop += 1;
        }

        if (analysis.crudeIndependentRiskDiff !== null) {
          estEffects.push(analysis.crudeIndependentRiskDiff);
          absErrors.push(Math.abs(analysis.crudeIndependentRiskDiff - spec.trueEffectRiskDiff));

          // Two-proportion 95% Wald CI coverage for unconfounded scenarios
          const bStats = analysis.strategies.find((s) => s.strategyKey === "base-strategy");
          const cStats = analysis.strategies.find((s) => s.strategyKey === "cand-strategy");
          if (
            !spec.isConfounded &&
            bStats &&
            cStats &&
            bStats.independentMasteryRate !== null &&
            cStats.independentMasteryRate !== null &&
            bStats.sampleSize > 0 &&
            cStats.sampleSize > 0
          ) {
            const p1 = cStats.independentMasteryRate;
            const p2 = bStats.independentMasteryRate;
            const se = Math.sqrt(
              (p1 * (1 - p1)) / cStats.sampleSize + (p2 * (1 - p2)) / bStats.sampleSize
            );
            const lo = analysis.crudeIndependentRiskDiff - 1.96 * se;
            const hi = analysis.crudeIndependentRiskDiff + 1.96 * se;
            ciEvaluated += 1;
            if (spec.trueEffectRiskDiff >= lo && spec.trueEffectRiskDiff <= hi) {
              ciCovered += 1;
            }
          }
        }
      }

      perScenarioResults.push({
        scenario: spec.key,
        cohortSize: size,
        repetitions,
        meanEstimatedEffect:
          estEffects.length > 0
            ? Number((estEffects.reduce((a, b) => a + b, 0) / estEffects.length).toFixed(4))
            : null,
        effectMae:
          absErrors.length > 0
            ? Number((absErrors.reduce((a, b) => a + b, 0) / absErrors.length).toFixed(4))
            : null,
        ci95CoverageRate:
          ciEvaluated > 0 ? Number((ciCovered / ciEvaluated).toFixed(3)) : null,
        recommendedRate: Number((recCount / repetitions).toFixed(3)),
        rejectedConfoundedRate: Number((rejCount / repetitions).toFixed(3)),
        abstainedRate: Number((absCount / repetitions).toFixed(3)),
        incorrectRecommendationRate: Number((incorrectRec / repetitions).toFixed(3)),
        appropriateAbstentionOrRejectionRate: Number((appropriateStop / repetitions).toFixed(3)),
      });
    }
  }

  const avg = (arr: number[]) =>
    arr.length > 0 ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(4)) : 0;

  const nullNeg = perScenarioResults.filter(
    (r) =>
      r.scenario === "NULL_NO_EFFECT" ||
      r.scenario === "NEGATIVE_EFFECT" ||
      r.scenario === "MULTIPLE_HYPOTHESES_NULL"
  );
  const large1k = perScenarioResults.filter(
    (r) => r.scenario === "GENUINE_LARGE_POSITIVE" && r.cohortSize >= 1000
  );
  const small1k = perScenarioResults.filter(
    (r) => r.scenario === "GENUINE_SMALL_POSITIVE" && r.cohortSize >= 1000
  );
  const confounded = perScenarioResults.filter((r) => {
    const spec = PREDEFINED_VALIDATION_SCENARIOS.find((s) => s.key === r.scenario);
    return spec?.isConfounded;
  });
  const unconfoundedMae = perScenarioResults
    .filter((r) => {
      const spec = PREDEFINED_VALIDATION_SCENARIOS.find((s) => s.key === r.scenario);
      return !spec?.isConfounded && r.effectMae !== null;
    })
    .map((r) => r.effectMae as number);
  const unconfoundedCi = perScenarioResults
    .filter((r) => r.ci95CoverageRate !== null)
    .map((r) => r.ci95CoverageRate as number);

  const powerLarge = avg(large1k.map((r) => r.recommendedRate));
  const powerSmall = avg(small1k.map((r) => r.recommendedRate));

  return {
    isSyntheticValidationOnly: true,
    disclaimer:
      "Synthetic Monte Carlo validation of statistical software only; recovering planted synthetic effects does NOT demonstrate discovery of genuine real-world educational findings.",
    cohortSizesEvaluated: cohortSizes,
    repetitionsPerScenarioPerSize: repetitions,
    totalSimulatedCohorts: runCounter,
    aggregateMetrics: {
      falsePositiveRateOnNullAndNegative: avg(nullNeg.map((r) => r.incorrectRecommendationRate)),
      falseNegativeRateOnGenuineLargeAt1000Plus: Number((1 - powerLarge).toFixed(4)),
      falseNegativeRateOnGenuineSmallAt1000Plus: Number((1 - powerSmall).toFixed(4)),
      statisticalPowerLargeAt1000Plus: powerLarge,
      statisticalPowerSmallAt1000Plus: powerSmall,
      confoundingDetectionRate: avg(confounded.map((r) => r.rejectedConfoundedRate)),
      incorrectRecommendationRateAcrossConfounded: avg(
        confounded.map((r) => r.incorrectRecommendationRate)
      ),
      appropriateAbstentionRateOnNullNegative: avg(
        nullNeg.map((r) => r.appropriateAbstentionOrRejectionRate)
      ),
      meanEffectEstimationErrorUnconfounded: avg(unconfoundedMae),
      meanCi95CoverageUnconfounded: avg(unconfoundedCi),
    },
    perScenarioResults,
  };
}
