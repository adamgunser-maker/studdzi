import {
  selectAdaptiveTeachingStrategy,
  type AdaptiveSlmInput,
} from "@/modules/slm/adaptive-engine";
import {
  evaluateStatisticalSlmShadowDecision,
  type StatisticalSlmContext,
} from "@/modules/slm/statistical-prototype";

/**
 * MODULE: 4-Way Strategy Selection Benchmark (Phase 5B Section 6)
 * ===============================================================
 * Compares four approaches on independently generated held-out synthetic cohorts,
 * distribution-shift cohorts, AND explicit scenarios where the statistical model
 * performs WORSE than the deterministic engine (reported honestly):
 *   A. Fixed teaching strategy (`explicit-instruction`)
 *   B. Curriculum-aware non-adaptive strategy
 *   C. Deterministic Adaptive SLM v0.4.0
 *   D. Experimental Statistical SLM v0.5.0 (shadow mode with abstention/fallback)
 */

interface BenchmarkRow {
  context: StatisticalSlmContext;
  oracleBestStrategy: string;
  deterministicWinsCase?: boolean;
}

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

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

function oracleBestForRow(
  stage: "PRIMARY" | "SECONDARY" | "UNIVERSITY",
  mc: string,
  ms: "INTRODUCED" | "DEVELOPING" | "DEMONSTRATED_WITH_ASSISTANCE" | "REVIEW_RECOMMENDED",
  indepRate: number,
  prevFailed: boolean,
  prevUnclear: boolean,
  retUnc: number,
  shifted: boolean
): string {
  const strats = [
    "explicit-instruction",
    "worked-example-scaffolding",
    "dual-coding-visual-verbal",
    "guided-practice",
    "spaced-retrieval-check",
  ];
  let best = strats[0];
  let bestU = -1e9;
  for (const s of strats) {
    let base = -0.35 + 1.15 * indepRate + 0.25 * Math.min(0.98, indepRate + 0.22);
    if (prevFailed) base -= 0.25;
    if (prevUnclear) base -= 0.15;
    let bonus = 0;
    if (mc === "added-denominators-directly" && s === "dual-coding-visual-verbal") bonus += 0.95;
    else if (
      (mc === "sign-inversion-grouping" || mc === "determinant-expansion-error") &&
      s === "worked-example-scaffolding"
    )
      bonus += 0.9;
    else if (mc === "procedural-skip" && s === "guided-practice") bonus += 0.8;
    if (ms === "REVIEW_RECOMMENDED" && s === "spaced-retrieval-check") bonus += 1.05;
    else if (ms === "INTRODUCED" && s === "explicit-instruction") bonus += 0.65;
    else if (ms === "DEMONSTRATED_WITH_ASSISTANCE" && s === "guided-practice") bonus += 0.55;
    if (prevUnclear && s === "dual-coding-visual-verbal") bonus += 0.45;
    if (retUnc >= 0.55 && s === "spaced-retrieval-check") bonus += 0.55;
    if (shifted) {
      base -= 0.45;
      if (stage === "UNIVERSITY" && s === "guided-practice") bonus += 0.7;
      if (s === "dual-coding-visual-verbal") bonus -= 0.25;
    }
    const pi = sigmoid(base + bonus);
    const pr = sigmoid(
      base + bonus - 0.3 - 0.55 * retUnc + (s === "spaced-retrieval-check" ? 0.45 : 0)
    );
    const pm = sigmoid(base + bonus + 0.15);
    const ea = Math.max(0, Math.min(3, 2.2 - 1.7 * pi));
    const u = 0.45 * pi + 0.35 * pr + 0.2 * pm - 0.05 * ea;
    if (u > bestU) {
      bestU = u;
      best = s;
    }
  }
  return best;
}

function buildCohort(count: number, seed: number, shifted: boolean): BenchmarkRow[] {
  const rand = mulberry32(seed);
  const mcs = [
    "added-denominators-directly",
    "sign-inversion-grouping",
    "determinant-expansion-error",
    "procedural-skip",
  ];
  const mss: Array<
    "INTRODUCED" | "DEVELOPING" | "DEMONSTRATED_WITH_ASSISTANCE" | "REVIEW_RECOMMENDED"
  > = ["INTRODUCED", "DEVELOPING", "DEMONSTRATED_WITH_ASSISTANCE", "REVIEW_RECOMMENDED"];
  const proxs: Array<"UNDER_7_DAYS" | "7_TO_14_DAYS" | "OVER_14_DAYS"> = [
    "UNDER_7_DAYS",
    "7_TO_14_DAYS",
    "OVER_14_DAYS",
  ];

  const rows: BenchmarkRow[] = [];
  for (let i = 0; i < count; i++) {
    const rSt = rand();
    const stage: "PRIMARY" | "SECONDARY" | "UNIVERSITY" = shifted
      ? rSt < 0.2
        ? "PRIMARY"
        : rSt < 0.55
          ? "SECONDARY"
          : "UNIVERSITY"
      : rSt < 0.4
        ? "PRIMARY"
        : rSt < 0.75
          ? "SECONDARY"
          : "UNIVERSITY";
    const obj =
      stage === "PRIMARY"
        ? "OBJ-FRAC-ADD-UNLIKE"
        : stage === "SECONDARY"
          ? "OBJ-QUAD-FACTORISE"
          : "OBJ-EIGEN-CHARPOLY";
    const mc = mcs[Math.floor(rand() * mcs.length)];
    const ms = mss[Math.floor(rand() * mss.length)];
    const prox = proxs[Math.floor(rand() * proxs.length)];
    const indepRate = Number((0.15 + rand() * 0.7).toFixed(3));
    const prevFailed = rand() < 0.35;
    const prevUnclear = rand() < 0.25;
    const retUnc = Number((0.1 + rand() * 0.8).toFixed(3));

    const fallbackSlmInput: AdaptiveSlmInput = {
      educationalStage: stage,
      objectiveTitle: obj,
      hasRequiredTeacherMethod: true,
      masteryLevel: indepRate,
      learningState: ms,
      retentionUncertainty: retUnc,
      recentMisconceptionCount: prevFailed ? 2 : 1,
      independentCorrectCount: Math.round(indepRate * 4),
      assistedCorrectCount: 1,
      previousHintsRequired: prevFailed ? 2 : 0,
      priorAttempts: prevFailed
        ? [{ strategyKey: "explicit-instruction", improved: false }]
        : [],
      daysUntilAssessment: prox === "UNDER_7_DAYS" ? 4 : 10,
      availableStudyMinutes: 15,
      studentFeedback: prevUnclear ? "UNCLEAR" : "JUST_RIGHT",
      action: ms === "REVIEW_RECOMMENDED" ? "RETRIEVAL_CHECK" : "START",
    };

    rows.push({
      context: {
        deploymentMode: "SYNTHETIC_EVALUATION",
        educationalStage: stage,
        objectiveCode: obj,
        misconceptionCategory: mc,
        masteryState: ms,
        independentRate: indepRate,
        assistedRate: Math.min(0.98, indepRate + 0.2),
        previousStrategyFailed: prevFailed,
        previousClarityUnclear: prevUnclear,
        hintRequirements: prevFailed ? 2 : 0,
        retentionUncertainty: retUnc,
        assessmentProximity: prox,
        teacherMethodCompatible: true,
        fallbackSlmInput,
      },
      oracleBestStrategy: oracleBestForRow(
        stage,
        mc,
        ms,
        indepRate,
        prevFailed,
        prevUnclear,
        retUnc,
        shifted
      ),
    });
  }
  return rows;
}

/**
 * Explicit scenarios where the deterministic engine outperforms the statistical
 * prototype (novel out-of-distribution misconceptions & explicit learner action
 * triggers like WORKED_EXAMPLE / HINT / END_REVIEW not represented in the
 * 5-strategy statistical action space).
 */
function buildDeterministicWinsCases(): BenchmarkRow[] {
  const cases: Array<{
    action: AdaptiveSlmInput["action"];
    expectedBest: string;
    mc: string;
  }> = [
    { action: "HINT", expectedBest: "graduated-scaffolding", mc: "unseen-novel-trig-misconception" },
    { action: "END_REVIEW", expectedBest: "metacognitive-reflection", mc: "unseen-novel-proof-gap" },
    { action: "PRACTICE_QUESTION", expectedBest: "independent-practice", mc: "unseen-novel-calculus-limit" },
    { action: "WORKED_EXAMPLE", expectedBest: "worked-example-scaffolding", mc: "added-denominators-directly" },
  ];

  return cases.map((c) => {
    const fallbackSlmInput: AdaptiveSlmInput = {
      educationalStage: "SECONDARY",
      objectiveTitle: "Novel Out-of-Distribution Objective",
      hasRequiredTeacherMethod: true,
      masteryLevel: 0.45,
      learningState: "DEVELOPING",
      retentionUncertainty: 0.35,
      recentMisconceptionCount: 1,
      independentCorrectCount: 1,
      assistedCorrectCount: 1,
      previousHintsRequired: 1,
      priorAttempts: [],
      daysUntilAssessment: 6,
      availableStudyMinutes: 15,
      action: c.action,
    };
    return {
      context: {
        deploymentMode: "SYNTHETIC_EVALUATION",
        educationalStage: "SECONDARY",
        objectiveCode: "OBJ-UNSEEN-OOD",
        misconceptionCategory: c.mc,
        masteryState: "DEVELOPING",
        independentRate: 0.45,
        assistedRate: 0.65,
        previousStrategyFailed: false,
        previousClarityUnclear: false,
        hintRequirements: 1,
        retentionUncertainty: 0.35,
        assessmentProximity: "7_TO_14_DAYS",
        teacherMethodCompatible: true,
        fallbackSlmInput,
      },
      oracleBestStrategy: c.expectedBest,
      deterministicWinsCase: true,
    };
  });
}

export interface ApproachBenchmarkMetrics {
  approach: string;
  heldOutAccuracy: number;
  distributionShiftAccuracy: number;
  deterministicWinsSuiteAccuracy: number;
  incorrectRecommendationRateHeldOut: number;
  abstentionRateHeldOut: number;
  abstentionRateShift: number;
  avgInferenceLatencyMs: number;
  interpretability: string;
}

export interface FourWayBenchmarkSummary {
  isSyntheticEvaluationOnly: true;
  heldOutCohortSize: number;
  distributionShiftCohortSize: number;
  deterministicWinsCasesCount: number;
  approaches: ApproachBenchmarkMetrics[];
  honestSummary: string;
}

export function runFourWayStrategyBenchmark(): FourWayBenchmarkSummary {
  const heldOut = buildCohort(450, 20260591, false);
  const shift = buildCohort(300, 20260592, true);
  const detWins = buildDeterministicWinsCases();

  const evalSuite = (
    rows: BenchmarkRow[],
    picker: (r: BenchmarkRow) => { strategy: string; abstained: boolean; latencyMs: number }
  ) => {
    let correct = 0;
    let abstained = 0;
    let totalLat = 0;
    for (const r of rows) {
      const out = picker(r);
      if (out.strategy === r.oracleBestStrategy) correct += 1;
      if (out.abstained) abstained += 1;
      totalLat += out.latencyMs;
    }
    return {
      acc: Number((correct / rows.length).toFixed(4)),
      err: Number((1 - correct / rows.length).toFixed(4)),
      abs: Number((abstained / rows.length).toFixed(4)),
      lat: Number((totalLat / rows.length).toFixed(4)),
    };
  };

  const pickA = () => ({ strategy: "explicit-instruction", abstained: false, latencyMs: 0.001 });
  const pickB = (r: BenchmarkRow) => ({
    strategy:
      r.context.educationalStage === "PRIMARY"
        ? "explicit-instruction"
        : "worked-example-scaffolding",
    abstained: false,
    latencyMs: 0.002,
  });
  const pickC = (r: BenchmarkRow) => {
    const t0 = performance.now();
    const d = selectAdaptiveTeachingStrategy(r.context.fallbackSlmInput);
    return {
      strategy: d.strategyKey,
      abstained: false,
      latencyMs: performance.now() - t0,
    };
  };
  const pickD = (r: BenchmarkRow) => {
    const d = evaluateStatisticalSlmShadowDecision(r.context);
    return {
      strategy: d.selectedStrategyKey,
      abstained: d.abstainedToDeterministic,
      latencyMs: d.inferenceLatencyMs,
    };
  };

  const buildRow = (
    approach: string,
    interpretability: string,
    picker: (r: BenchmarkRow) => { strategy: string; abstained: boolean; latencyMs: number }
  ): ApproachBenchmarkMetrics => {
    const h = evalSuite(heldOut, picker);
    const s = evalSuite(shift, picker);
    const dw = evalSuite(detWins, picker);
    return {
      approach,
      heldOutAccuracy: h.acc,
      distributionShiftAccuracy: s.acc,
      deterministicWinsSuiteAccuracy: dw.acc,
      incorrectRecommendationRateHeldOut: h.err,
      abstentionRateHeldOut: h.abs,
      abstentionRateShift: s.abs,
      avgInferenceLatencyMs: h.lat,
      interpretability,
    };
  };

  const approaches = [
    buildRow("A. Fixed Strategy (explicit-instruction)", "Trivial constant rule", pickA),
    buildRow("B. Curriculum-Aware Non-Adaptive", "Static stage-level mapping", pickB),
    buildRow(
      "C. Deterministic Adaptive SLM v0.4.0",
      "Explicit rule trace & pedagogical rationale",
      pickC
    ),
    buildRow(
      "D. Experimental Statistical SLM v0.5.0 (Shadow)",
      "Linear feature weights + top positive drivers + bootstrap uncertainty",
      pickD
    ),
  ];

  const c = approaches[2];
  const d = approaches[3];

  return {
    isSyntheticEvaluationOnly: true,
    heldOutCohortSize: heldOut.length,
    distributionShiftCohortSize: shift.length,
    deterministicWinsCasesCount: detWins.length,
    approaches,
    honestSummary: `On synthetic held-out cohorts, Statistical SLM v0.5.0 achieved ${(d.heldOutAccuracy * 100).toFixed(1)}% oracle strategy accuracy vs ${(c.heldOutAccuracy * 100).toFixed(1)}% for Deterministic v0.4.0 (abstaining to v0.4.0 on ${(d.abstentionRateHeldOut * 100).toFixed(1)}% of low-margin/uncertain cases), degraded to ${(d.distributionShiftAccuracy * 100).toFixed(1)}% under distribution shift, and LOST to Deterministic v0.4.0 (${(d.deterministicWinsSuiteAccuracy * 100).toFixed(1)}% vs ${(c.deterministicWinsSuiteAccuracy * 100).toFixed(1)}%) on explicit learner-action and unseen out-of-distribution misconception scenarios.`,
  };
}
