import {
  RESEARCH_SIGNAL_SCHEMA_VERSION,
  type ResearchSignalEvent,
} from "./research-signal-schema";

/**
 * MODULE: Reproducible Seeded Synthetic Student Population Generator (Phase 5A)
 * ============================================================================
 * Generates deterministic fictional cohorts of 100, 1,000, or 10,000 learners
 * across Primary, Secondary, and University stages.
 *
 * Guarantees:
 * - 100% synthetic (`isSynthetic: true`); NEVER mixes with real student records.
 * - Zero stereotypical relationships based on protected characteristics,
 *   disabilities, or diagnostic labels.
 * - Supports planted true educational effects AND planted misleading/confounded
 *   correlations so the Collective Research Engine can be tested against known
 *   ground truth.
 */

export type SyntheticCohortSize = 100 | 1000 | 10000;

export type PlantedScenarioMode =
  | "GENUINE_FRACTION_DENOMINATOR_IMPROVEMENT"
  | "CONFOUNDED_SELECTION_BIAS_SIMPSON"
  | "MIXED_MULTI_STAGE_POPULATION";

export interface SyntheticCohortResult {
  cohortRunId: string;
  seed: number;
  cohortSize: SyntheticCohortSize;
  scenarioMode: PlantedScenarioMode;
  isSynthetic: true;
  label: "SYNTHETIC_POPULATION_ONLY_NOT_REAL_STUDENTS";
  plantedGroundTruth: string;
  stageCounts: Record<"PRIMARY" | "SECONDARY" | "UNIVERSITY", number>;
  signals: ResearchSignalEvent[];
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSyntheticPopulationCohort(input: {
  cohortSize: SyntheticCohortSize;
  seed?: number;
  scenarioMode?: PlantedScenarioMode;
  protocolVersion?: string;
}): SyntheticCohortResult {
  const seed = input.seed ?? 20260501;
  const scenarioMode =
    input.scenarioMode ?? "GENUINE_FRACTION_DENOMINATOR_IMPROVEMENT";
  const protocolVersion = input.protocolVersion ?? "proto-5a-frac-v1.0";
  const rand = createMulberry32(seed);
  const cohortRunId = `synth_${scenarioMode.slice(0, 8).toLowerCase()}_${input.cohortSize}_s${seed}`;

  const signals: ResearchSignalEvent[] = [];
  const stageCounts: Record<"PRIMARY" | "SECONDARY" | "UNIVERSITY", number> = {
    PRIMARY: 0,
    SECONDARY: 0,
    UNIVERSITY: 0,
  };

  for (let i = 0; i < input.cohortSize; i++) {
    const rStage = rand();
    const educationalStage: "PRIMARY" | "SECONDARY" | "UNIVERSITY" =
      scenarioMode === "GENUINE_FRACTION_DENOMINATOR_IMPROVEMENT"
        ? "PRIMARY"
        : rStage < 0.4
          ? "PRIMARY"
          : rStage < 0.78
            ? "SECONDARY"
            : "UNIVERSITY";
    stageCounts[educationalStage] += 1;

    const rBase = rand();
    const baselineMasteryBand: "LOW" | "MEDIUM" | "HIGH" =
      rBase < 0.35 ? "LOW" : rBase < 0.75 ? "MEDIUM" : "HIGH";

    // Strategy assignment & planted effect
    let teachingStrategyKey: string;
    let questionDifficultyBand: "FOUNDATIONAL" | "STANDARD" | "CHALLENGE" = "STANDARD";
    let pIndependent: number;
    let pRetained: number;
    let pMissingRetention = 0.08;
    let assistanceLevel: "NONE" | "SINGLE_HINT" | "MULTI_HINT" | "WORKED_SOLUTION" = "NONE";
    let syntheticLearnerClusterKey = `synth_l_${i}`;

    if (scenarioMode === "GENUINE_FRACTION_DENOMINATOR_IMPROVEMENT") {
      // Balanced randomized assignment across 3 strategies (no baseline selection bias)
      const rStrat = rand();
      teachingStrategyKey =
        rStrat < 0.333
          ? "explicit-instruction"
          : rStrat < 0.666
            ? "worked-example-scaffolding"
            : "dual-coding-visual-verbal";

      const baseBoost =
        baselineMasteryBand === "HIGH"
          ? 0.14
          : baselineMasteryBand === "MEDIUM"
            ? 0.05
            : -0.05;

      if (teachingStrategyKey === "explicit-instruction") {
        pIndependent = 0.44 + baseBoost;
        pRetained = 0.36 + baseBoost;
      } else if (teachingStrategyKey === "worked-example-scaffolding") {
        pIndependent = 0.57 + baseBoost;
        pRetained = 0.51 + baseBoost;
      } else {
        // Planted genuine improvement: dual-coding visual-verbal bar strips + teacher table
        pIndependent = 0.66 + baseBoost;
        pRetained = 0.61 + baseBoost;
      }
      assistanceLevel = rand() < 0.2 ? "SINGLE_HINT" : "NONE";
    } else if (scenarioMode === "CONFOUNDED_SELECTION_BIAS_SIMPSON") {
      // Planted misleading correlation:
      // "flash-hint-shortcut" appears higher overall ONLY because HIGH-baseline learners
      // were overwhelmingly assigned to it on FOUNDATIONAL questions with heavy hints,
      // while within every baseline stratum it performs WORSE than worked-example-scaffolding,
      // has high missing delayed retention, and collapses on delayed retention!
      const isFlash =
        baselineMasteryBand === "HIGH" ? rand() < 0.85 : rand() < 0.15;
      teachingStrategyKey = isFlash
        ? "flash-hint-shortcut"
        : "worked-example-scaffolding";

      if (isFlash) {
        questionDifficultyBand = "FOUNDATIONAL";
        assistanceLevel = rand() < 0.72 ? "MULTI_HINT" : "SINGLE_HINT";
        pMissingRetention = 0.52; // Heavy missing delayed retrieval
        // Within each stratum, flash-hint-shortcut is ACTUALLY worse than worked-example-scaffolding!
        pIndependent =
          baselineMasteryBand === "HIGH"
            ? 0.72
            : baselineMasteryBand === "MEDIUM"
              ? 0.38
              : 0.18;
        pRetained = 0.22; // Short-term surface gain without long-term retention
        // Planted repeated-learner clustering for 35% of flash rows
        if (rand() < 0.35) {
          syntheticLearnerClusterKey = `synth_repeat_${i % 6}`;
        }
      } else {
        questionDifficultyBand = "CHALLENGE";
        assistanceLevel = rand() < 0.15 ? "SINGLE_HINT" : "NONE";
        pMissingRetention = 0.08;
        pIndependent =
          baselineMasteryBand === "HIGH"
            ? 0.84
            : baselineMasteryBand === "MEDIUM"
              ? 0.58
              : 0.36;
        pRetained =
          baselineMasteryBand === "HIGH"
            ? 0.78
            : baselineMasteryBand === "MEDIUM"
              ? 0.54
              : 0.32;
      }
    } else {
      // MIXED_MULTI_STAGE_POPULATION
      const strats = [
        "explicit-instruction",
        "worked-example-scaffolding",
        "dual-coding-visual-verbal",
        "guided-practice",
        "spaced-retrieval-check",
      ];
      teachingStrategyKey = strats[Math.floor(rand() * strats.length)];
      pIndependent = 0.52 + (baselineMasteryBand === "HIGH" ? 0.15 : 0);
      pRetained = 0.46 + (baselineMasteryBand === "HIGH" ? 0.14 : 0);
      assistanceLevel = rand() < 0.25 ? "SINGLE_HINT" : "NONE";
    }

    const independentMastered = rand() < pIndependent;
    const assistedCorrect =
      assistanceLevel !== "NONE" ? rand() < 0.88 : false;
    const retentionMissing = rand() < pMissingRetention;
    const delayedRetained = !retentionMissing && rand() < pRetained;

    signals.push({
      schemaVersion: RESEARCH_SIGNAL_SCHEMA_VERSION,
      protocolVersion,
      isSynthetic: true,
      cohortRunId,
      syntheticLearnerClusterKey,
      educationalStage,
      subjectCode:
        educationalStage === "PRIMARY"
          ? "NZ-Y7-MATH"
          : educationalStage === "SECONDARY"
            ? "NCEA-L1-MATH"
            : "UNI-LINALG",
      standardisedObjectiveCode:
        educationalStage === "PRIMARY"
          ? "OBJ-FRAC-ADD-UNLIKE"
          : educationalStage === "SECONDARY"
            ? "OBJ-QUAD-FACTORISE"
            : "OBJ-EIGEN-CHARPOLY",
      misconceptionCategory:
        educationalStage === "PRIMARY"
          ? "added-denominators-directly"
          : educationalStage === "SECONDARY"
            ? "sign-inversion-grouping"
            : "determinant-expansion-error",
      teachingStrategyKey,
      teachingStrategyVersion: "pedagogy-library-v1.0.0",
      priorMasteryState:
        baselineMasteryBand === "HIGH"
          ? "DEMONSTRATED_WITH_ASSISTANCE"
          : baselineMasteryBand === "MEDIUM"
            ? "DEVELOPING"
            : "INTRODUCED",
      baselineMasteryBand,
      questionDifficultyBand,
      assistanceLevel,
      hintProgressionCount:
        assistanceLevel === "NONE"
          ? 0
          : assistanceLevel === "SINGLE_HINT"
            ? 1
            : 3,
      independentOutcome: independentMastered
        ? "MASTERED"
        : rand() < 0.4
          ? "PARTIAL"
          : "NOT_MASTERED",
      assistedOutcome:
        assistanceLevel === "NONE"
          ? "NOT_APPLICABLE"
          : assistedCorrect
            ? "CORRECT_WITH_HELP"
            : "INCORRECT",
      delayedRetrievalOutcome: retentionMissing
        ? "MISSING"
        : delayedRetained
          ? "RETAINED"
          : "FORGOTTEN",
      attemptsRequired: independentMastered
        ? 1 + Math.floor(rand() * 2)
        : 2 + Math.floor(rand() * 3),
      elapsedTimeCategory: rand() < 0.65 ? "5M_TO_15M" : "15M_TO_30M",
      assessmentProximityCategory:
        rand() < 0.4 ? "UNDER_7_DAYS" : "7_TO_14_DAYS",
      strategyChangedDuringRelay: teachingStrategyKey !== "explicit-instruction",
      relayCompleted: rand() < 0.9,
      structuredExplanationClarity:
        independentMastered && rand() < 0.8 ? "CLEAR" : "PARTIALLY_CLEAR",
      selfReportedConfidenceBand:
        rand() < 0.45 ? "HIGH" : rand() < 0.8 ? "MODERATE" : "LOW",
      curriculumMethodCompatible: true,
      dataQualityFlag: retentionMissing
        ? "PARTIAL_MISSING_RETENTION"
        : "COMPLETE",
    });
  }

  return {
    cohortRunId,
    seed,
    cohortSize: input.cohortSize,
    scenarioMode,
    isSynthetic: true,
    label: "SYNTHETIC_POPULATION_ONLY_NOT_REAL_STUDENTS",
    plantedGroundTruth:
      scenarioMode === "GENUINE_FRACTION_DENOMINATOR_IMPROVEMENT"
        ? "Planted true effect: dual-coding-visual-verbal outperforms explicit-instruction by ~+22pp on independent mastery and ~+25pp on delayed retention under balanced baselines."
        : scenarioMode === "CONFOUNDED_SELECTION_BIAS_SIMPSON"
          ? "Planted misleading correlation: flash-hint-shortcut looks superior overall due to Simpson's paradox, baseline selection bias, easier questions, heavy hints, missing retention, and repeated learner clustering — MUST BE REJECTED."
          : "Balanced multi-stage synthetic population across Primary, Secondary, and University.",
    stageCounts,
    signals,
  };
}
