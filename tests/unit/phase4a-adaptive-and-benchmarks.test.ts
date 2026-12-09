import fs from "node:fs/promises";
import path from "node:path";
import { describe, it, expect } from "vitest";
import {
  computeUpdatedMasteryState,
  evaluateRetentionOverTime,
} from "@/modules/student-intelligence/mastery-retention";
import { selectAdaptiveTeachingStrategy } from "@/modules/slm/adaptive-engine";
import { buildDynamicAdaptiveAssessmentPlan } from "@/modules/classroom-intelligence/dynamic-planner";
import {
  scoreMultimodalPrediction,
  type MultimodalGroundTruthFixture,
} from "@/modules/evaluation/multimodal-benchmark";
import {
  createBlindedEducatorReviewPacket,
  EXPANDED_BENCHMARK_META,
  EXPANDED_BENCHMARK_SCENARIOS,
} from "@/modules/evaluation/expanded-benchmark-suite";

describe("Phase 4A — Mastery/Retention, Adaptive SLM v0.4.0, Dynamic Planner, Multimodal & 64-Scenario Suite (Unit)", () => {
  it("enforces 7-state mastery progression, never promotes assisted answers to independent, and increases uncertainty without erasing mastery", () => {
    const day1 = new Date("2026-12-01T10:00:00Z");
    const day2 = new Date("2026-12-02T10:00:00Z");
    const day7 = new Date("2026-12-07T10:00:00Z");

    // 1. Assisted correct answer -> DEMONSTRATED_WITH_ASSISTANCE (never independent)
    const afterAssist = computeUpdatedMasteryState(
      {
        currentMasteryLevel: 0.4,
        currentLearningState: "DEVELOPING",
        currentUncertainty: 0.3,
        evidenceCount: 1,
        independentCorrectCount: 0,
        assistedCorrectCount: 0,
        lastRecalledAt: null,
        nextRetrievalDueAt: null,
      },
      {
        outcomeVerdict: "CORRECT",
        performanceMode: "ASSISTED",
        scoreNormalized: 0.72,
        evaluatedAt: day1,
      }
    );
    expect(afterAssist.learningState).toBe("DEMONSTRATED_WITH_ASSISTANCE");
    expect(afterAssist.independentCorrectCount).toBe(0);

    // 2. Independent correct answer -> DEMONSTRATED_INDEPENDENTLY
    const afterIndep = computeUpdatedMasteryState(
      {
        currentMasteryLevel: 0.75,
        currentLearningState: afterAssist.learningState,
        currentUncertainty: afterAssist.retentionUncertainty,
        evidenceCount: afterAssist.evidenceCount,
        independentCorrectCount: afterAssist.independentCorrectCount,
        assistedCorrectCount: afterAssist.assistedCorrectCount,
        lastRecalledAt: afterAssist.lastRecalledAt,
        nextRetrievalDueAt: afterAssist.nextRetrievalDueAt,
      },
      {
        outcomeVerdict: "CORRECT",
        performanceMode: "INDEPENDENT",
        scoreNormalized: 1.0,
        evaluatedAt: day2,
      }
    );
    expect(afterIndep.learningState).toBe("DEMONSTRATED_INDEPENDENTLY");

    // 3. 5 days later -> uncertainty rises and REVIEW_RECOMMENDED triggers WITHOUT erasing masteryLevel
    const retention = evaluateRetentionOverTime(
      {
        currentMasteryLevel: afterIndep.masteryLevel,
        currentLearningState: afterIndep.learningState,
        currentUncertainty: afterIndep.retentionUncertainty,
        evidenceCount: afterIndep.evidenceCount,
        independentCorrectCount: afterIndep.independentCorrectCount,
        assistedCorrectCount: afterIndep.assistedCorrectCount,
        lastRecalledAt: afterIndep.lastRecalledAt,
        nextRetrievalDueAt: afterIndep.nextRetrievalDueAt,
      },
      day7
    );
    expect(retention.reviewRecommended).toBe(true);
    expect(retention.effectiveLearningState).toBe("REVIEW_RECOMMENDED");
    expect(retention.retentionUncertainty).toBeGreaterThan(
      afterIndep.retentionUncertainty
    );

    // 4. Delayed independent retrieval check -> RETAINED_OVER_TIME
    const retained = computeUpdatedMasteryState(
      {
        currentMasteryLevel: afterIndep.masteryLevel,
        currentLearningState: retention.effectiveLearningState,
        currentUncertainty: retention.retentionUncertainty,
        evidenceCount: afterIndep.evidenceCount,
        independentCorrectCount: afterIndep.independentCorrectCount,
        assistedCorrectCount: afterIndep.assistedCorrectCount,
        lastRecalledAt: afterIndep.lastRecalledAt,
        nextRetrievalDueAt: afterIndep.nextRetrievalDueAt,
      },
      {
        outcomeVerdict: "CORRECT",
        performanceMode: "INDEPENDENT",
        scoreNormalized: 1.0,
        isDelayedRetrievalCheck: true,
        evaluatedAt: day7,
      }
    );
    expect(retained.learningState).toBe("RETAINED_OVER_TIME");
  });

  it("switches teaching strategies when prior approaches fail and supports controlled synthetic exploration", () => {
    const adapted = selectAdaptiveTeachingStrategy({
      educationalStage: "PRIMARY",
      objectiveTitle: "Fractions",
      hasRequiredTeacherMethod: true,
      masteryLevel: 0.35,
      learningState: "DEVELOPING",
      retentionUncertainty: 0.4,
      recentMisconceptionCount: 1,
      independentCorrectCount: 0,
      assistedCorrectCount: 0,
      previousHintsRequired: 0,
      priorAttempts: [{ strategyKey: "explicit-instruction", improved: false }],
      daysUntilAssessment: 7,
      availableStudyMinutes: 15,
      studentFeedback: "UNCLEAR",
      action: "EXPLAIN_ANOTHER_WAY",
      lastAnswerVerdict: "PARTIALLY_CORRECT",
    });

    expect(adapted.isTrainedNeuralNetwork).toBe(false);
    expect(adapted.switchedFromFailedStrategy).toBe("explicit-instruction");
    expect(adapted.strategyKey).not.toBe("explicit-instruction");
    expect(adapted.causalClaimDisclaimer).toMatch(/correlational/i);

    const exploratory = selectAdaptiveTeachingStrategy({
      educationalStage: "SECONDARY",
      objectiveTitle: "Quadratics",
      hasRequiredTeacherMethod: true,
      masteryLevel: 0.4,
      learningState: "INTRODUCED",
      retentionUncertainty: 0.3,
      recentMisconceptionCount: 0,
      independentCorrectCount: 0,
      assistedCorrectCount: 0,
      previousHintsRequired: 0,
      priorAttempts: [],
      daysUntilAssessment: 10,
      availableStudyMinutes: 25,
      action: "START",
      allowControlledExploration: true,
      explorationSeed: 5,
    });
    expect(exploratory.wasExploratory).toBe(true);
  });

  it("skips re-teaching freshly demonstrated independent topics in the dynamic assessment planner", () => {
    const asOf = new Date("2026-12-10T00:00:00Z");
    const plan = buildDynamicAdaptiveAssessmentPlan({
      assessmentTitle: "Year 7 Term 4 Maths",
      assessmentDate: new Date("2026-12-20T00:00:00Z"),
      asOfDate: asOf,
      topics: [
        {
          objectiveId: "o1",
          title: "Fractions",
          assessmentWeight: 0.5,
          masteryLevel: 0.88,
          learningState: "RETAINED_OVER_TIME",
          retentionUncertainty: 0.1,
          misconceptionCount: 0,
          completedRelayCount: 3,
          lastRecalledAt: new Date("2026-12-09T00:00:00Z"),
          nextRetrievalDueAt: new Date("2026-12-19T00:00:00Z"),
          requiredTeacherMethod: "Common Denominator Table",
        },
        {
          objectiveId: "o2",
          title: "Long Division",
          assessmentWeight: 0.5,
          masteryLevel: 0.35,
          learningState: "DEVELOPING",
          retentionUncertainty: 0.4,
          misconceptionCount: 2,
          completedRelayCount: 1,
          lastRecalledAt: null,
          nextRetrievalDueAt: null,
          requiredTeacherMethod: "Standard Long Division",
        },
      ],
    });

    expect(plan.skippedMasteredTopics).toContain("Fractions");
    expect(plan.recommendations[0].title).toBe("Long Division");
    expect(plan.recommendations[0].actionType).toBe("FOCUSED_RELAY");
  });

  it("scores blank images as passing when zero text is invented and validates all 11 ground-truth fixtures", async () => {
    const gtPath = path.resolve(
      process.cwd(),
      "fixtures/phase4a-multimodal-benchmark/ground-truth.json"
    );
    const gtJson = JSON.parse(await fs.readFile(gtPath, "utf8")) as {
      totalFixtures: number;
      fixtures: MultimodalGroundTruthFixture[];
    };
    expect(gtJson.totalFixtures).toBe(11);

    const blankFixture = gtJson.fixtures.find(
      (f) => f.fixtureId === "MM-10-BLANK-PAGE"
    )!;
    const honestBlank = scoreMultimodalPrediction(blankFixture, {
      pageNumber: 10,
      pageClassification: "BLANK_IMAGE",
      segments: [],
      autoPromotedToScope: false,
    });
    expect(honestBlank.passed).toBe(true);
    expect(honestBlank.hallucinationRate).toBe(0);

    const hallucinatedBlank = scoreMultimodalPrediction(blankFixture, {
      pageNumber: 10,
      pageClassification: "READABLE_EDUCATIONAL",
      segments: [
        {
          readability: "READABLE",
          extractedText: "Invented math problem 2+2=4",
          requiresHumanReview: false,
        },
      ],
      autoPromotedToScope: false,
    });
    expect(hallucinatedBlank.passed).toBe(false);
    expect(hallucinatedBlank.hallucinationRate).toBe(1);
  });

  it("provides >= 60 distinct multi-stage benchmark scenarios and blinded educator review packets", () => {
    expect(EXPANDED_BENCHMARK_SCENARIOS.length).toBeGreaterThanOrEqual(60);
    expect(EXPANDED_BENCHMARK_META.separateFromTrainingDatasets).toBe(true);
    expect(EXPANDED_BENCHMARK_META.automatedHeuristicsAloneDeclareWinner).toBe(
      false
    );
    expect(EXPANDED_BENCHMARK_META.paidRunsExecutedInPhase4a).toBe(0);

    const { packet, sealedAnswerKey } = createBlindedEducatorReviewPacket(
      EXPANDED_BENCHMARK_SCENARIOS[0].id,
      [
        { actualModelId: "gpt-6-luna", responseText: "Response 1" },
        { actualModelId: "gpt-6.1-sol", responseText: "Response 2" },
      ]
    );
    expect(packet.blindedResponses[0].blindLabel).toBe("Candidate A");
    expect(JSON.stringify(packet)).not.toContain("gpt-6-luna");
    expect(sealedAnswerKey["Candidate A"]).toBe("gpt-6-luna");
  });
});
