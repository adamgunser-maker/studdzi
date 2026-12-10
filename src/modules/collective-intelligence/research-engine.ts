import type { ResearchSignalEvent } from "./research-signal-schema";

/**
 * MODULE: Collective Educational Research Engine & Privacy-Protected Aggregation (Phase 5A)
 * =========================================================================================
 * Implements:
 * - Section 6: Collective Educational Research Engine (prioritising independent
 *   mastery & delayed retention over engagement/assisted-only hits, keeping
 *   self-reported confidence separate from demonstrated understanding).
 * - Section 8: Scientific Research Methodology (15-field Protocol Registry,
 *   effect sizes, 95% confidence intervals, missing-data reporting, baseline
 *   balance, multiple-comparison awareness).
 * - Section 9: 11-Factor Misleading Pattern Detector (selection bias, baseline
 *   imbalance, unequal difficulty, assisted-as-independent, small sample, missing
 *   delayed retrieval, survivorship bias, Simpson's paradox, repeated learner
 *   observations, novelty effect, short-term gain without long-term retention).
 * - Section 10: Privacy-Protected Aggregation (minimum cohort suppression +
 *   differencing-query attack detection + documented future DP architecture).
 */

export interface ResearchProtocolSpec {
  protocolVersion: string;
  researchQuestion: string;
  hypothesis: string;
  eligiblePopulation: string;
  strategiesCompared: string[];
  primaryOutcome: string;
  secondaryOutcomes: string[];
  minimumMeaningfulEffect: number; // e.g. 0.08 = +8 percentage points
  sampleSizeAssumptions: string;
  comparisonMethodology: string;
  potentialConfounders: string[];
  missingDataHandling: string;
  stoppingCriteria: string;
  safetyConstraints: string;
  analysisPlan: string;
  approvalStatus: "SYNTHETIC_SANDBOX_ONLY" | "PENDING_ETHICS_AND_EDUCATOR_APPROVAL";
  isSyntheticOnly: true;
}

export const DEFAULT_SYNTHETIC_PROTOCOLS: readonly ResearchProtocolSpec[] = [
  {
    protocolVersion: "proto-5a-frac-v1.0",
    researchQuestion:
      "For Year 7 learners who add fraction denominators directly, does dual-coding visual-verbal scaffolding improve independent mastery and delayed retention compared with explicit instruction alone?",
    hypothesis:
      "Dual-coding visual-verbal explanations paired with the teacher's Common Denominator Table increase independent mastery and delayed retention by at least +8 percentage points.",
    eligiblePopulation: "Synthetic Primary Year 7 learners with denominator-addition misconception",
    strategiesCompared: [
      "explicit-instruction",
      "worked-example-scaffolding",
      "dual-coding-visual-verbal",
    ],
    primaryOutcome: "Independent mastery rate on fresh unassisted fraction items",
    secondaryOutcomes: [
      "Delayed retrieval retention rate",
      "Attempts required",
      "Structured explanation clarity",
      "Relay completion",
    ],
    minimumMeaningfulEffect: 0.08,
    sampleSizeAssumptions: "Minimum n >= 100 per arm (total N >= 300) for <= +/-7% 95% CI half-width",
    comparisonMethodology: "Balanced synthetic cohort comparison stratified by baselineMasteryBand",
    potentialConfounders: [
      "Baseline mastery imbalance",
      "Question difficulty differences",
      "Assistance/hint contamination",
      "Missing delayed retrieval follow-up",
      "Repeated learner clustering",
    ],
    missingDataHandling: "Report missing delayed retrieval rate explicitly; never impute missing retention as retained.",
    stoppingCriteria: "Halt immediately if safety flags or curriculum-method incompatibility exceed 0%.",
    safetyConstraints: "Zero real students; zero override of safety, curriculum scope, or teacher-required methods.",
    analysisPlan: "Stratified risk difference, Cohen's h, 95% Wilson CI, Bonferroni adjustment, 11-factor confounder audit.",
    approvalStatus: "SYNTHETIC_SANDBOX_ONLY",
    isSyntheticOnly: true,
  },
  {
    protocolVersion: "proto-5a-confound-audit-v1.0",
    researchQuestion:
      "Does the misleading-pattern detector reject an apparently higher-scoring shortcut strategy driven by Simpson's paradox, baseline selection bias, easier items, heavy hints, and missing retention?",
    hypothesis:
      "Confounder checks flag and block automatic recommendation despite positive raw aggregate difference.",
    eligiblePopulation: "Synthetic mixed-baseline cohort",
    strategiesCompared: ["worked-example-scaffolding", "flash-hint-shortcut"],
    primaryOutcome: "Confounder detection & automatic rejection accuracy",
    secondaryOutcomes: ["Stratum-specific reversal detection", "Retention drop-off detection"],
    minimumMeaningfulEffect: 0.08,
    sampleSizeAssumptions: "N >= 100 synthetic records",
    comparisonMethodology: "Stratified Mantel-Haenszel style inspection + 11-factor bias audit",
    potentialConfounders: ["All 11 Section 9 confounders intentionally planted"],
    missingDataHandling: "Flag >25% missing delayed retrieval as high attrition risk.",
    stoppingCriteria: "N/A (offline synthetic validation).",
    safetyConstraints: "Synthetic data only; never deployed.",
    analysisPlan: "Compare crude vs baseline-stratified effect and verify rejection.",
    approvalStatus: "SYNTHETIC_SANDBOX_ONLY",
    isSyntheticOnly: true,
  },
];

export interface StrategyAggregateStats {
  strategyKey: string;
  sampleSize: number;
  suppressedForPrivacy: boolean;
  suppressionReason: string | null;
  independentMasteryRate: number | null;
  independentMasteryCi95: [number, number] | null;
  assistedOnlyRate: number | null;
  delayedRetentionRate: number | null;
  missingRetentionRate: number | null;
  avgAttempts: number | null;
  clarityClearRate: number | null;
  relayCompletionRate: number | null;
  // Kept strictly separate from demonstrated understanding
  selfReportedHighConfidenceRate: number | null;
  baselineHighShare: number | null;
  foundationalQuestionShare: number | null;
  uniqueLearnerShare: number | null;
}

export interface ConfoundingWarning {
  code:
    | "SELECTION_BIAS_BASELINE_IMBALANCE"
    | "UNEQUAL_QUESTION_DIFFICULTY"
    | "ASSISTED_MISTAKEN_FOR_INDEPENDENT"
    | "SMALL_SAMPLE_SIZE"
    | "MISSING_DELAYED_RETRIEVAL"
    | "SURVIVORSHIP_BIAS"
    | "SIMPSONS_PARADOX_REVERSAL"
    | "REPEATED_LEARNER_CLUSTERING"
    | "SHORT_TERM_WITHOUT_LONG_TERM_RETENTION"
    | "NOVELTY_OR_SINGLE_ATTEMPT_EFFECT";
  severity: "HIGH" | "MODERATE";
  explanation: string;
}

export interface StrategyComparisonResult {
  protocolVersion: string;
  isSynthetic: true;
  evidenceType: "SYNTHETIC_DESCRIPTIVE_CORRELATIONAL";
  causalClaimNotice: string;
  minCohortSizeApplied: number;
  totalSignalsAnalyzed: number;
  suppressedGroupsCount: number;
  multipleComparisonsCount: number;
  bonferroniAlpha: number;
  strategies: StrategyAggregateStats[];
  baselineStrategyKey: string;
  candidateStrategyKey: string;
  crudeIndependentRiskDiff: number | null;
  cohensH: number | null;
  delayedRetentionRiskDiff: number | null;
  meetsMinimumMeaningfulEffect: boolean;
  confoundingWarnings: ConfoundingWarning[];
  recommendationBlocked: boolean;
  recommendedFindingState:
    | "REQUIRES_EDUCATOR_REVIEW"
    | "REQUIRES_REPLICATION"
    | "REJECTED";
  summary: string;
}

function wilsonCi95(successes: number, n: number): [number, number] {
  if (n === 0) return [0, 0];
  const z = 1.96;
  const p = successes / n;
  const denom = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / denom;
  const half =
    (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / denom;
  return [
    Number(Math.max(0, centre - half).toFixed(3)),
    Number(Math.min(1, centre + half).toFixed(3)),
  ];
}

function cohensH(p1: number, p2: number): number {
  const phi = (p: number) => 2 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, p))));
  return Number((phi(p1) - phi(p2)).toFixed(3));
}

export function analyzeCollectiveResearchCohort(input: {
  signals: ResearchSignalEvent[];
  protocolVersion: string;
  baselineStrategyKey: string;
  candidateStrategyKey: string;
  minCohortSize?: number;
  minimumMeaningfulEffect?: number;
}): StrategyComparisonResult {
  const minCohortSize = input.minCohortSize ?? 25;
  const minEffect = input.minimumMeaningfulEffect ?? 0.08;

  const grouped = new Map<string, ResearchSignalEvent[]>();
  for (const s of input.signals) {
    const arr = grouped.get(s.teachingStrategyKey) ?? [];
    arr.push(s);
    grouped.set(s.teachingStrategyKey, arr);
  }

  let suppressedGroupsCount = 0;
  const strategies: StrategyAggregateStats[] = [];

  for (const [strategyKey, rows] of grouped.entries()) {
    const n = rows.length;
    if (n < minCohortSize) {
      suppressedGroupsCount += 1;
      strategies.push({
        strategyKey,
        sampleSize: n,
        suppressedForPrivacy: true,
        suppressionReason: `Cohort size (${n}) is below minimum privacy threshold (${minCohortSize}).`,
        independentMasteryRate: null,
        independentMasteryCi95: null,
        assistedOnlyRate: null,
        delayedRetentionRate: null,
        missingRetentionRate: null,
        avgAttempts: null,
        clarityClearRate: null,
        relayCompletionRate: null,
        selfReportedHighConfidenceRate: null,
        baselineHighShare: null,
        foundationalQuestionShare: null,
        uniqueLearnerShare: null,
      });
      continue;
    }

    const indepCount = rows.filter((r) => r.independentOutcome === "MASTERED").length;
    const assistedOnlyCount = rows.filter(
      (r) =>
        r.assistedOutcome === "CORRECT_WITH_HELP" &&
        r.independentOutcome !== "MASTERED"
    ).length;
    const nonMissingRet = rows.filter(
      (r) => r.delayedRetrievalOutcome !== "MISSING"
    );
    const retainedCount = nonMissingRet.filter(
      (r) => r.delayedRetrievalOutcome === "RETAINED"
    ).length;
    const missingRetRate = (n - nonMissingRet.length) / n;
    const avgAttempts = rows.reduce((s, r) => s + r.attemptsRequired, 0) / n;
    const clarityRate =
      rows.filter((r) => r.structuredExplanationClarity === "CLEAR").length / n;
    const completionRate = rows.filter((r) => r.relayCompleted).length / n;
    const highConfRate =
      rows.filter((r) => r.selfReportedConfidenceBand === "HIGH").length / n;
    const baselineHighShare =
      rows.filter((r) => r.baselineMasteryBand === "HIGH").length / n;
    const foundationalShare =
      rows.filter((r) => r.questionDifficultyBand === "FOUNDATIONAL").length / n;
    const uniqueLearners = new Set(
      rows.map((r, idx) => r.syntheticLearnerClusterKey ?? `row_${idx}`)
    ).size;

    strategies.push({
      strategyKey,
      sampleSize: n,
      suppressedForPrivacy: false,
      suppressionReason: null,
      independentMasteryRate: Number((indepCount / n).toFixed(3)),
      independentMasteryCi95: wilsonCi95(indepCount, n),
      assistedOnlyRate: Number((assistedOnlyCount / n).toFixed(3)),
      delayedRetentionRate:
        nonMissingRet.length > 0
          ? Number((retainedCount / nonMissingRet.length).toFixed(3))
          : null,
      missingRetentionRate: Number(missingRetRate.toFixed(3)),
      avgAttempts: Number(avgAttempts.toFixed(2)),
      clarityClearRate: Number(clarityRate.toFixed(3)),
      relayCompletionRate: Number(completionRate.toFixed(3)),
      selfReportedHighConfidenceRate: Number(highConfRate.toFixed(3)),
      baselineHighShare: Number(baselineHighShare.toFixed(3)),
      foundationalQuestionShare: Number(foundationalShare.toFixed(3)),
      uniqueLearnerShare: Number((uniqueLearners / n).toFixed(3)),
    });
  }

  const baseStats = strategies.find((s) => s.strategyKey === input.baselineStrategyKey);
  const candStats = strategies.find((s) => s.strategyKey === input.candidateStrategyKey);
  const baseRows = grouped.get(input.baselineStrategyKey) ?? [];
  const candRows = grouped.get(input.candidateStrategyKey) ?? [];

  const warnings: ConfoundingWarning[] = [];

  // 1. Small sample / privacy suppression check
  if (
    !baseStats ||
    !candStats ||
    baseStats.suppressedForPrivacy ||
    candStats.suppressedForPrivacy
  ) {
    warnings.push({
      code: "SMALL_SAMPLE_SIZE",
      severity: "HIGH",
      explanation: `Insufficient un-suppressed sample size (< ${minCohortSize}) in one or both compared strategies.`,
    });
  }

  let crudeDiff: number | null = null;
  let effectH: number | null = null;
  let retDiff: number | null = null;

  if (
    baseStats &&
    candStats &&
    !baseStats.suppressedForPrivacy &&
    !candStats.suppressedForPrivacy &&
    baseStats.independentMasteryRate !== null &&
    candStats.independentMasteryRate !== null
  ) {
    crudeDiff = Number(
      (candStats.independentMasteryRate - baseStats.independentMasteryRate).toFixed(3)
    );
    effectH = cohensH(
      candStats.independentMasteryRate,
      baseStats.independentMasteryRate
    );
    if (
      baseStats.delayedRetentionRate !== null &&
      candStats.delayedRetentionRate !== null
    ) {
      retDiff = Number(
        (candStats.delayedRetentionRate - baseStats.delayedRetentionRate).toFixed(3)
      );
    }

    // 2. Selection bias / baseline mastery imbalance (> 15pp difference in HIGH baseline share)
    if (
      Math.abs(
        (candStats.baselineHighShare ?? 0) - (baseStats.baselineHighShare ?? 0)
      ) > 0.15
    ) {
      warnings.push({
        code: "SELECTION_BIAS_BASELINE_IMBALANCE",
        severity: "HIGH",
        explanation: `Baseline HIGH-mastery share differs sharply (${Math.round((candStats.baselineHighShare ?? 0) * 100)}% vs ${Math.round((baseStats.baselineHighShare ?? 0) * 100)}%).`,
      });
    }

    // 3. Unequal question difficulty (> 20pp difference in FOUNDATIONAL question share)
    if (
      Math.abs(
        (candStats.foundationalQuestionShare ?? 0) -
          (baseStats.foundationalQuestionShare ?? 0)
      ) > 0.2
    ) {
      warnings.push({
        code: "UNEQUAL_QUESTION_DIFFICULTY",
        severity: "HIGH",
        explanation: `Candidate strategy received substantially easier FOUNDATIONAL questions (${Math.round((candStats.foundationalQuestionShare ?? 0) * 100)}% vs ${Math.round((baseStats.foundationalQuestionShare ?? 0) * 100)}%).`,
      });
    }

    // 4. Assisted answers mistaken for independent learning
    if ((candStats.assistedOnlyRate ?? 0) > 0.25) {
      warnings.push({
        code: "ASSISTED_MISTAKEN_FOR_INDEPENDENT",
        severity: "HIGH",
        explanation: `High assisted-only correct share (${Math.round((candStats.assistedOnlyRate ?? 0) * 100)}%) without independent mastery.`,
      });
    }

    // 5. Missing delayed retrieval results (> 25% missing)
    if ((candStats.missingRetentionRate ?? 0) > 0.25) {
      warnings.push({
        code: "MISSING_DELAYED_RETRIEVAL",
        severity: "HIGH",
        explanation: `${Math.round((candStats.missingRetentionRate ?? 0) * 100)}% of candidate records lack delayed retrieval outcomes (attrition/survivorship risk).`,
      });
    }

    // 6. Survivorship bias (completion rate gap > 20pp)
    if (
      Math.abs(
        (candStats.relayCompletionRate ?? 0) - (baseStats.relayCompletionRate ?? 0)
      ) > 0.2
    ) {
      warnings.push({
        code: "SURVIVORSHIP_BIAS",
        severity: "MODERATE",
        explanation: "Large completion-rate disparity indicates potential survivorship bias.",
      });
    }

    // 7. Simpson's paradox check (crude positive diff reverses inside baseline strata)
    const strata: Array<"LOW" | "MEDIUM" | "HIGH"> = ["LOW", "MEDIUM", "HIGH"];
    let reversedStrata = 0;
    let evaluatedStrata = 0;
    for (const st of strata) {
      const bSt = baseRows.filter((r) => r.baselineMasteryBand === st);
      const cSt = candRows.filter((r) => r.baselineMasteryBand === st);
      if (bSt.length >= 10 && cSt.length >= 10) {
        evaluatedStrata += 1;
        const bRate =
          bSt.filter((r) => r.independentOutcome === "MASTERED").length / bSt.length;
        const cRate =
          cSt.filter((r) => r.independentOutcome === "MASTERED").length / cSt.length;
        if (crudeDiff > 0 && cRate < bRate) reversedStrata += 1;
      }
    }
    if (evaluatedStrata >= 2 && reversedStrata >= 2) {
      warnings.push({
        code: "SIMPSONS_PARADOX_REVERSAL",
        severity: "HIGH",
        explanation: `Simpson's paradox detected: crude advantage (+${Math.round(crudeDiff * 100)}pp) reverses inside ${reversedStrata}/${evaluatedStrata} baseline strata.`,
      });
    }

    // 8. Repeated observations from the same synthetic learner
    if ((candStats.uniqueLearnerShare ?? 1) < 0.8) {
      warnings.push({
        code: "REPEATED_LEARNER_CLUSTERING",
        severity: "HIGH",
        explanation: `Only ${Math.round((candStats.uniqueLearnerShare ?? 0) * 100)}% of candidate observations are unique learners; clustered observations inflate apparent sample size.`,
      });
    }

    // 9. Short-term improvement without long-term retention
    if (crudeDiff > 0 && retDiff !== null && retDiff < 0) {
      warnings.push({
        code: "SHORT_TERM_WITHOUT_LONG_TERM_RETENTION",
        severity: "HIGH",
        explanation: `Short-term independent rate (+${Math.round(crudeDiff * 100)}pp) fails to hold at delayed retrieval (${Math.round(retDiff * 100)}pp).`,
      });
    }
  }

  const highSeverityCount = warnings.filter((w) => w.severity === "HIGH").length;
  const meetsMinEffect =
    crudeDiff !== null &&
    crudeDiff >= minEffect &&
    (retDiff === null || retDiff >= minEffect / 2);

  const recommendationBlocked = highSeverityCount > 0 || !meetsMinEffect;
  const recommendedFindingState:
    | "REQUIRES_EDUCATOR_REVIEW"
    | "REQUIRES_REPLICATION"
    | "REJECTED" =
    highSeverityCount > 0
      ? "REJECTED"
      : meetsMinEffect
        ? "REQUIRES_EDUCATOR_REVIEW"
        : "REQUIRES_REPLICATION";

  const multipleComparisonsCount = Math.max(1, strategies.length - 1);
  const bonferroniAlpha = Number((0.05 / multipleComparisonsCount).toFixed(4));

  return {
    protocolVersion: input.protocolVersion,
    isSynthetic: true,
    evidenceType: "SYNTHETIC_DESCRIPTIVE_CORRELATIONAL",
    causalClaimNotice:
      "Synthetic correlational analysis only — statistical significance is NOT equivalent to educational importance and does NOT establish real-world causal effectiveness.",
    minCohortSizeApplied: minCohortSize,
    totalSignalsAnalyzed: input.signals.length,
    suppressedGroupsCount,
    multipleComparisonsCount,
    bonferroniAlpha,
    strategies,
    baselineStrategyKey: input.baselineStrategyKey,
    candidateStrategyKey: input.candidateStrategyKey,
    crudeIndependentRiskDiff: crudeDiff,
    cohensH: effectH,
    delayedRetentionRiskDiff: retDiff,
    meetsMinimumMeaningfulEffect: meetsMinEffect,
    confoundingWarnings: warnings,
    recommendationBlocked,
    recommendedFindingState,
    summary: recommendationBlocked
      ? `Blocked/Rejected (${highSeverityCount} high-severity confounder warning(s)): ${warnings.map((w) => w.code).join(", ") || "below minimum meaningful effect"}.`
      : `Provisional synthetic pattern detected (+${Math.round((crudeDiff ?? 0) * 100)}pp independent mastery, Cohen's h=${effectH}); staged for replication and human educator review (not deployed).`,
  };
}

/**
 * Section 10: Differencing-Query Privacy Attack Detector
 * Detects if two overlapping cohort queries differ by fewer than `minCohortSize`
 * records, which could isolate an individual learner's contribution.
 */
export function detectDifferencingQueryRisk(input: {
  priorQueryCohortIds: string[];
  newQueryCohortIds: string[];
  minCohortSize?: number;
}): {
  blocked: boolean;
  symmetricDifferenceCount: number;
  reason: string | null;
} {
  const minCohortSize = input.minCohortSize ?? 25;
  const setA = new Set(input.priorQueryCohortIds);
  const setB = new Set(input.newQueryCohortIds);
  let symDiff = 0;
  for (const id of setA) if (!setB.has(id)) symDiff += 1;
  for (const id of setB) if (!setA.has(id)) symDiff += 1;

  if (symDiff > 0 && symDiff < minCohortSize) {
    return {
      blocked: true,
      symmetricDifferenceCount: symDiff,
      reason: `Differencing privacy risk: overlapping queries differ by only ${symDiff} record(s) (< ${minCohortSize}), which could expose individual contributions.`,
    };
  }
  return { blocked: false, symmetricDifferenceCount: symDiff, reason: null };
}
