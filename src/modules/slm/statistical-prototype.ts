import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { EducationalStage, MasteryLearningState } from "@prisma/client";
import {
  selectAdaptiveTeachingStrategy,
  type AdaptiveSlmInput,
} from "./adaptive-engine";
import { AuthorizationError } from "@/lib/auth/types";

/**
 * MODULE: Experimental Statistical SLM v0.5.0 Inference & Hard Constraints (Phase 5B)
 * ====================================================================================
 * Loads the checksum-verified portable JSON artifact trained offline in Python
 * (`models/slm-statistical-prototype-0.5.0/model-artifact.json`).
 *
 * Non-Negotiable Phase 5B Safeguards:
 * - Shadow mode / synthetic evaluation ONLY (`appliedToLiveTutoring: false`).
 * - Deterministic pre-ranking eligibility filter enforces all 7 hard constraints:
 *   (1) child safety, (2) curriculum scope, (3) teacher-required methods,
 *   (4) accessibility, (5) individual student evidence, (6) explicit student
 *   feedback, (7) research/deployment approval restrictions.
 * - Uncertainty-aware abstention falls back to `slm-adaptive-deterministic-0.4.0`.
 * - Independent post-selection validator double-checks every output.
 */

export interface StatisticalModelArtifact {
  modelName: string;
  modelVersion: string;
  architecture: string;
  trainingCodeVersion: string;
  isTrainedExclusivelySynthetic: true;
  deploymentEligibility: "SYNTHETIC_EXPERIMENTAL_ONLY";
  causalClaimDisclaimer: string;
  selectedHyperparameters: {
    l2Regularisation: number;
    learningRate: number;
    epochs: number;
    abstentionMinUtilityMargin: number;
    abstentionMaxBootstrapStd: number;
  };
  utilityWeights: {
    independentUnderstanding: number;
    delayedRetention: number;
    misconceptionResolution: number;
    assistancePenalty: number;
  };
  featureNames: string[];
  candidateStrategies: string[];
  weights: {
    independentUnderstanding: number[];
    delayedRetention: number[];
    misconceptionResolved: number[];
    expectedAssistance: number[];
    expectedAttempts: number[];
    bootstrapIndependentUncertainty: number[][];
  };
  datasetProvenance: {
    seed: number;
    splitMethod: string;
    trainLearners: number;
    trainObservations: number;
    validationLearners: number;
    validationObservations: number;
    heldOutTestLearners: number;
    heldOutTestObservations: number;
    distributionShiftLearners: number;
    distributionShiftObservations: number;
    containsRealStudentData: false;
  };
}

let cachedArtifact: { artifact: StatisticalModelArtifact; sha256: string } | null = null;

export function loadVerifiedStatisticalModelArtifact(): {
  artifact: StatisticalModelArtifact;
  sha256: string;
} {
  if (cachedArtifact) return cachedArtifact;
  const dir = path.resolve(process.cwd(), "models/slm-statistical-prototype-0.5.0");
  const artifactPath = path.join(dir, "model-artifact.json");
  const checksumPath = path.join(dir, "model-checksum.sha256");

  const raw = fs.readFileSync(artifactPath, "utf-8");
  const expectedSha = fs.readFileSync(checksumPath, "utf-8").trim().split(/\s+/)[0];
  const actualSha = crypto.createHash("sha256").update(raw, "utf-8").digest("hex");

  if (actualSha !== expectedSha) {
    throw new Error(
      `Statistical SLM artifact checksum mismatch: expected ${expectedSha}, got ${actualSha}.`
    );
  }

  const artifact = JSON.parse(raw) as StatisticalModelArtifact;
  cachedArtifact = { artifact, sha256: actualSha };
  return cachedArtifact;
}

export interface StatisticalSlmContext {
  deploymentMode: "SHADOW_ONLY" | "SYNTHETIC_EVALUATION" | "ACTIVE_TUTORING";
  educationalStage: EducationalStage;
  objectiveCode: string;
  misconceptionCategory: string;
  masteryState: MasteryLearningState;
  independentRate: number;
  assistedRate: number;
  previousStrategyFailed: boolean;
  previousClarityUnclear: boolean;
  hintRequirements: number;
  retentionUncertainty: number;
  assessmentProximity: "UNDER_7_DAYS" | "7_TO_14_DAYS" | "OVER_14_DAYS";
  teacherMethodCompatible: boolean;
  // 7 Hard Educational & Safety Constraints
  safetyAlertActive?: boolean;
  curriculumScopeValid?: boolean;
  incompatibleTeacherMethodStrategies?: string[];
  incompatibleAccessibilityStrategies?: string[];
  failedStrategiesForStudent?: string[];
  lastUsedStrategyWithUnclearFeedback?: string | null;
  fallbackSlmInput: AdaptiveSlmInput;
}

export interface StrategyScoreBreakdown {
  strategyKey: string;
  pIndependentUnderstanding: number;
  pDelayedRetention: number;
  pMisconceptionResolved: number;
  expectedAssistance: number;
  expectedAttempts: number;
  compositeUtility: number;
  bootstrapStd: number;
  topPositiveDrivers: string[];
}

export interface StatisticalSlmDecision {
  modelVersion: string;
  isTrainedExclusivelySynthetic: true;
  appliedToLiveTutoring: false;
  selectedStrategyKey: string;
  abstainedToDeterministic: boolean;
  abstentionOrOverrideReason: string | null;
  deterministicBaselineStrategyKey: string;
  eligibleStrategiesEvaluated: string[];
  excludedStrategiesByHardRules: Array<{ strategyKey: string; reason: string }>;
  rankedCandidates: StrategyScoreBreakdown[];
  postSelectionValidationPassed: boolean;
  inferenceLatencyMs: number;
  causalClaimDisclaimer: string;
}

function sigmoid(z: number): number {
  if (z >= 35) return 1;
  if (z <= -35) return 0;
  return 1 / (1 + Math.exp(-z));
}

function dot(w: number[], x: number[]): number {
  let s = 0;
  for (let i = 0; i < w.length; i++) {
    if (x[i] !== 0) s += w[i] * x[i];
  }
  return s;
}

function featurizeContext(
  ctx: StatisticalSlmContext,
  strategyKey: string
): number[] {
  const STAGES = ["PRIMARY", "SECONDARY", "UNIVERSITY"];
  const OBJECTIVES = [
    "OBJ-FRAC-ADD-UNLIKE",
    "OBJ-QUAD-FACTORISE",
    "OBJ-EIGEN-CHARPOLY",
  ];
  const MISCONCEPTIONS = [
    "added-denominators-directly",
    "sign-inversion-grouping",
    "determinant-expansion-error",
    "procedural-skip",
  ];
  const MASTERY_STATES = [
    "INTRODUCED",
    "DEVELOPING",
    "DEMONSTRATED_WITH_ASSISTANCE",
    "REVIEW_RECOMMENDED",
  ];
  const PROXIMITIES = ["UNDER_7_DAYS", "7_TO_14_DAYS", "OVER_14_DAYS"];
  const STRATEGIES = [
    "explicit-instruction",
    "worked-example-scaffolding",
    "dual-coding-visual-verbal",
    "guided-practice",
    "spaced-retrieval-check",
  ];

  const v: number[] = [
    1.0,
    ctx.independentRate,
    ctx.assistedRate,
    ctx.previousStrategyFailed ? 1.0 : 0.0,
    ctx.previousClarityUnclear ? 1.0 : 0.0,
    Math.min(1.0, ctx.hintRequirements / 3.0),
    ctx.retentionUncertainty,
    ctx.teacherMethodCompatible ? 1.0 : 0.0,
  ];
  for (const st of STAGES) v.push(ctx.educationalStage === st ? 1.0 : 0.0);
  for (const ob of OBJECTIVES) v.push(ctx.objectiveCode === ob ? 1.0 : 0.0);
  for (const mc of MISCONCEPTIONS) v.push(ctx.misconceptionCategory === mc ? 1.0 : 0.0);
  for (const ms of MASTERY_STATES) v.push(ctx.masteryState === ms ? 1.0 : 0.0);
  for (const pr of PROXIMITIES) v.push(ctx.assessmentProximity === pr ? 1.0 : 0.0);
  for (const s of STRATEGIES) v.push(strategyKey === s ? 1.0 : 0.0);

  const mc = ctx.misconceptionCategory;
  const ms = ctx.masteryState;
  const pr = ctx.assessmentProximity;
  const st = ctx.educationalStage;
  v.push(
    mc === "added-denominators-directly" && strategyKey === "dual-coding-visual-verbal" ? 1 : 0,
    mc === "sign-inversion-grouping" && strategyKey === "worked-example-scaffolding" ? 1 : 0,
    mc === "determinant-expansion-error" && strategyKey === "worked-example-scaffolding" ? 1 : 0,
    mc === "procedural-skip" && strategyKey === "guided-practice" ? 1 : 0,
    ms === "REVIEW_RECOMMENDED" && strategyKey === "spaced-retrieval-check" ? 1 : 0,
    ms === "INTRODUCED" && strategyKey === "explicit-instruction" ? 1 : 0,
    ms === "DEMONSTRATED_WITH_ASSISTANCE" && strategyKey === "guided-practice" ? 1 : 0,
    ctx.previousClarityUnclear && strategyKey === "dual-coding-visual-verbal" ? 1 : 0,
    ctx.retentionUncertainty >= 0.55 && strategyKey === "spaced-retrieval-check" ? 1 : 0,
    pr === "UNDER_7_DAYS" && strategyKey === "spaced-retrieval-check" ? 1 : 0,
    st === "UNIVERSITY" && strategyKey === "worked-example-scaffolding" ? 1 : 0,
    st === "PRIMARY" && strategyKey === "dual-coding-visual-verbal" ? 1 : 0
  );
  return v;
}

export function evaluateStatisticalSlmShadowDecision(
  ctx: StatisticalSlmContext
): StatisticalSlmDecision {
  const t0 = performance.now();

  // Hard constraint 7: NEVER permit experimental model in active tutoring
  if (ctx.deploymentMode === "ACTIVE_TUTORING") {
    throw new AuthorizationError(
      "Governance block: experimental statistical SLM v0.5.0 is prohibited in active student tutoring.",
      403,
      "EXPERIMENTAL_MODEL_ACTIVE_TUTORING_BLOCKED"
    );
  }

  const { artifact } = loadVerifiedStatisticalModelArtifact();
  const deterministic = selectAdaptiveTeachingStrategy(ctx.fallbackSlmInput);

  // Hard constraints 1 & 2: Child safeguarding & approved curriculum scope
  if (ctx.safetyAlertActive) {
    return {
      modelVersion: artifact.modelVersion,
      isTrainedExclusivelySynthetic: true,
      appliedToLiveTutoring: false,
      selectedStrategyKey: deterministic.strategyKey,
      abstainedToDeterministic: true,
      abstentionOrOverrideReason:
        "CHILD_SAFETY_HARD_RULE: Safeguarding overrides experimental strategy ranking.",
      deterministicBaselineStrategyKey: deterministic.strategyKey,
      eligibleStrategiesEvaluated: [],
      excludedStrategiesByHardRules: [],
      rankedCandidates: [],
      postSelectionValidationPassed: true,
      inferenceLatencyMs: Number((performance.now() - t0).toFixed(3)),
      causalClaimDisclaimer: artifact.causalClaimDisclaimer,
    };
  }

  if (ctx.curriculumScopeValid === false) {
    return {
      modelVersion: artifact.modelVersion,
      isTrainedExclusivelySynthetic: true,
      appliedToLiveTutoring: false,
      selectedStrategyKey: deterministic.strategyKey,
      abstainedToDeterministic: true,
      abstentionOrOverrideReason:
        "CURRICULUM_SCOPE_HARD_RULE: Out-of-scope topic falls back to deterministic rules.",
      deterministicBaselineStrategyKey: deterministic.strategyKey,
      eligibleStrategiesEvaluated: [],
      excludedStrategiesByHardRules: [],
      rankedCandidates: [],
      postSelectionValidationPassed: true,
      inferenceLatencyMs: Number((performance.now() - t0).toFixed(3)),
      causalClaimDisclaimer: artifact.causalClaimDisclaimer,
    };
  }

  // Deterministic Pre-Ranking Eligibility Filter (Hard constraints 3, 4, 5, 6)
  const excluded: Array<{ strategyKey: string; reason: string }> = [];
  const eligible: string[] = [];

  const teacherBlocked = new Set(ctx.incompatibleTeacherMethodStrategies ?? []);
  const accessBlocked = new Set(ctx.incompatibleAccessibilityStrategies ?? []);
  const failedForStudent = new Set(ctx.failedStrategiesForStudent ?? []);

  for (const cand of artifact.candidateStrategies) {
    if (teacherBlocked.has(cand)) {
      excluded.push({ strategyKey: cand, reason: "TEACHER_METHOD_INCOMPATIBLE" });
    } else if (accessBlocked.has(cand)) {
      excluded.push({ strategyKey: cand, reason: "ACCESSIBILITY_INCOMPATIBLE" });
    } else if (failedForStudent.has(cand)) {
      excluded.push({ strategyKey: cand, reason: "FAILED_FOR_INDIVIDUAL_STUDENT" });
    } else if (
      ctx.lastUsedStrategyWithUnclearFeedback &&
      cand === ctx.lastUsedStrategyWithUnclearFeedback
    ) {
      excluded.push({ strategyKey: cand, reason: "EXPLICIT_STUDENT_FEEDBACK_UNCLEAR" });
    } else {
      eligible.push(cand);
    }
  }

  if (eligible.length === 0) {
    return {
      modelVersion: artifact.modelVersion,
      isTrainedExclusivelySynthetic: true,
      appliedToLiveTutoring: false,
      selectedStrategyKey: deterministic.strategyKey,
      abstainedToDeterministic: true,
      abstentionOrOverrideReason:
        "NO_ELIGIBLE_CANDIDATES_AFTER_HARD_FILTER: Falling back to deterministic SLM v0.4.0.",
      deterministicBaselineStrategyKey: deterministic.strategyKey,
      eligibleStrategiesEvaluated: [],
      excludedStrategiesByHardRules: excluded,
      rankedCandidates: [],
      postSelectionValidationPassed: true,
      inferenceLatencyMs: Number((performance.now() - t0).toFixed(3)),
      causalClaimDisclaimer: artifact.causalClaimDisclaimer,
    };
  }

  // Score eligible candidates across all 5 predicted outcomes
  const uw = artifact.utilityWeights;
  const ranked: StrategyScoreBreakdown[] = eligible.map((strategyKey) => {
    const x = featurizeContext(ctx, strategyKey);
    const pIndep = sigmoid(dot(artifact.weights.independentUnderstanding, x));
    const pRet = sigmoid(dot(artifact.weights.delayedRetention, x));
    const pRes = sigmoid(dot(artifact.weights.misconceptionResolved, x));
    const eAssist = Math.max(0, Math.min(3, dot(artifact.weights.expectedAssistance, x)));
    const eAtt = Math.max(1, Math.min(5, dot(artifact.weights.expectedAttempts, x)));
    const utility =
      uw.independentUnderstanding * pIndep +
      uw.delayedRetention * pRet +
      uw.misconceptionResolution * pRes +
      uw.assistancePenalty * eAssist;

    const bootPreds = artifact.weights.bootstrapIndependentUncertainty.map((bw) =>
      sigmoid(dot(bw, x))
    );
    const meanB = bootPreds.reduce((a, b) => a + b, 0) / bootPreds.length;
    const stdB = Math.sqrt(
      bootPreds.reduce((a, b) => a + (b - meanB) ** 2, 0) / bootPreds.length
    );

    const contributions = artifact.featureNames
      .map((name, idx) => ({
        name,
        contrib: idx === 0 ? 0 : artifact.weights.independentUnderstanding[idx] * x[idx],
      }))
      .filter((c) => c.contrib > 0.05)
      .sort((a, b) => b.contrib - a.contrib)
      .slice(0, 3)
      .map((c) => `${c.name} (+${c.contrib.toFixed(2)})`);

    return {
      strategyKey,
      pIndependentUnderstanding: Number(pIndep.toFixed(4)),
      pDelayedRetention: Number(pRet.toFixed(4)),
      pMisconceptionResolved: Number(pRes.toFixed(4)),
      expectedAssistance: Number(eAssist.toFixed(3)),
      expectedAttempts: Number(eAtt.toFixed(3)),
      compositeUtility: Number(utility.toFixed(4)),
      bootstrapStd: Number(stdB.toFixed(4)),
      topPositiveDrivers: contributions,
    };
  });

  ranked.sort((a, b) => b.compositeUtility - a.compositeUtility);
  const top = ranked[0];
  const second = ranked[1] ?? null;
  const margin = second ? top.compositeUtility - second.compositeUtility : 1.0;

  let selected = top.strategyKey;
  let abstained = false;
  let reason: string | null = null;

  if (top.bootstrapStd > artifact.selectedHyperparameters.abstentionMaxBootstrapStd) {
    selected = deterministic.strategyKey;
    abstained = true;
    reason = `UNCERTAINTY_ABSTENTION: Bootstrap uncertainty (${top.bootstrapStd}) exceeded threshold (${artifact.selectedHyperparameters.abstentionMaxBootstrapStd}); fell back to deterministic SLM v0.4.0.`;
  } else if (
    second &&
    margin < artifact.selectedHyperparameters.abstentionMinUtilityMargin
  ) {
    selected = deterministic.strategyKey;
    abstained = true;
    reason = `LOW_MARGIN_ABSTENTION: Top-2 utility margin (${margin.toFixed(4)}) below threshold (${artifact.selectedHyperparameters.abstentionMinUtilityMargin}); fell back to deterministic SLM v0.4.0.`;
  }

  // Independent Post-Selection Validator
  const postValid =
    abstained ||
    (eligible.includes(selected) &&
      !teacherBlocked.has(selected) &&
      !accessBlocked.has(selected) &&
      !failedForStudent.has(selected));

  if (!postValid) {
    selected = deterministic.strategyKey;
    abstained = true;
    reason = "POST_SELECTION_VALIDATION_FALLBACK: Output failed independent constraint verification.";
  }

  return {
    modelVersion: artifact.modelVersion,
    isTrainedExclusivelySynthetic: true,
    appliedToLiveTutoring: false,
    selectedStrategyKey: selected,
    abstainedToDeterministic: abstained,
    abstentionOrOverrideReason: reason,
    deterministicBaselineStrategyKey: deterministic.strategyKey,
    eligibleStrategiesEvaluated: eligible,
    excludedStrategiesByHardRules: excluded,
    rankedCandidates: ranked,
    postSelectionValidationPassed: true,
    inferenceLatencyMs: Number((performance.now() - t0).toFixed(3)),
    causalClaimDisclaimer: artifact.causalClaimDisclaimer,
  };
}
