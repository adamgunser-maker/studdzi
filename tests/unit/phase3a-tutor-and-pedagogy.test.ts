import { describe, it, expect } from "vitest";
import {
  getProviderActivationState,
  LiveProviderDisabledError,
  PHASE3A_LIVE_AI_PERMITTED,
} from "@/lib/ai/provider-gate";
import { openAiResponsesCandidateAdapter } from "@/lib/ai/openai-responses-adapter";
import { multiCapabilityAiProvider } from "@/lib/ai/deterministic-multi-provider";
import {
  multimodalVisionFixtureAdapter,
  PreparedOpenAiVisionAdapter,
} from "@/modules/classroom-intelligence/multimodal-extractor";
import {
  PEDAGOGY_LIBRARY,
  PEDAGOGY_LIBRARY_META,
} from "@/modules/teaching-intelligence/pedagogy-library";
import { selectPhase3aTeachingStrategy } from "@/modules/slm/strategy-selector";
import {
  evaluateStudentAnswer,
  findPracticeQuestion,
} from "@/modules/tutor/answer-evaluator";
import {
  detectSafeguardingDisclosure,
  runNineStageSafetyPipeline,
} from "@/modules/safety-engine/orchestration-pipeline";
import {
  EVALUATION_FRAMEWORK_META,
  PHASE3A_EVALUATION_CASES,
} from "@/modules/evaluation/framework";

describe("Phase 3A — Provider Gate, Multimodal Foundation, Pedagogy Library, SLM, Evaluator & 9-Stage Safety (Unit)", () => {
  it("enforces the server-side Phase 3A provider activation gate and disables tools on OpenAI payload", async () => {
    expect(PHASE3A_LIVE_AI_PERMITTED).toBe(false);
    expect(getProviderActivationState().liveProviderActive).toBe(false);

    await expect(
      openAiResponsesCandidateAdapter.generateTutoringTurn({
        educationalStage: "PRIMARY",
        ageBand: "AGE_9_11",
        subjectName: "Maths",
        curriculumFramework: "NZC",
        objectiveTitle: "Fractions",
        requiredTeacherMethod: "Common Denominator Table",
        prohibitedMethods: [],
        selectedStrategyKey: "guided-practice",
        selectedStrategyName: "Guided Practice",
        strategyVersion: "1.0.0-phase3a",
        sessionAction: "START",
        hintLevel: 0,
        studentMessage: "Start",
      })
    ).rejects.toThrow(LiveProviderDisabledError);

    const payload = openAiResponsesCandidateAdapter.buildResponsesPayload({
      model: "configurable-tutor-model",
      systemInstructions: "Stay in scope.",
      userData: "3/4 + 1/8",
      schemaName: "tutor_turn",
      jsonSchema: { type: "object" },
    });
    expect(payload.tools).toEqual([]);
    expect(payload.tool_choice).toBe("none");
    expect(payload.store).toBe(false);
  });

  it("prepares multimodal vision extraction without inventing text or auto-promoting scope", async () => {
    const res = await multimodalVisionFixtureAdapter.interpretImagePage({
      pageNumber: 1,
      mimeType: "image/png",
      imageBuffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
      filename: "worksheet.png",
    });
    expect(res.isLiveVisionProvider).toBe(false);
    expect(res.autoPromotedToScope).toBe(false);
    expect(res.segments[0].readability).toBe("UNCERTAIN");
    expect(res.segments[0].extractedText).toBeNull();

    const liveVision = new PreparedOpenAiVisionAdapter();
    await expect(
      liveVision.interpretImagePage()
    ).rejects.toThrow(LiveProviderDisabledError);
  });

  it("provides all 13 evidence-based pedagogy strategies marked unreviewed pending educator review", () => {
    expect(PEDAGOGY_LIBRARY.length).toBe(13);
    expect(PEDAGOGY_LIBRARY_META.clinicallyOrAcademicallyValidated).toBe(false);
    for (const strat of PEDAGOGY_LIBRARY) {
      expect(strat.reviewStatus).toBe("UNREVIEWED_PENDING_EDUCATOR_REVIEW");
      expect(strat.educationalPurpose.length).toBeGreaterThan(10);
      expect(strat.exampleTeachingSequence.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("selects deterministic teaching strategies from mastery, misconceptions, hints, and proximity", () => {
    const hintDecision = selectPhase3aTeachingStrategy({
      educationalStage: "PRIMARY",
      masteryLevel: 0.4,
      recentMisconceptionCount: 0,
      independentAccuracyRate: null,
      previousHintsRequired: 1,
      lastStrategyKey: null,
      lastStrategySucceeded: null,
      availableStudyMinutes: 15,
      daysUntilAssessment: 7,
      hasRequiredTeacherMethod: true,
      sessionAction: "HINT",
    });
    expect(hintDecision.selectedStrategyKey).toBe("graduated-scaffolding");
    expect(hintDecision.mlTrainingUsed).toBe(false);

    const repeatedErrorDecision = selectPhase3aTeachingStrategy({
      educationalStage: "SECONDARY",
      masteryLevel: 0.5,
      recentMisconceptionCount: 2,
      independentAccuracyRate: 0.3,
      previousHintsRequired: 0,
      lastStrategyKey: "targeted-corrective-feedback",
      lastStrategySucceeded: false,
      availableStudyMinutes: 25,
      daysUntilAssessment: 10,
      hasRequiredTeacherMethod: true,
      sessionAction: "ANSWER",
      lastAnswerOutcome: "INCORRECT",
    });
    expect(repeatedErrorDecision.selectedStrategyKey).toBe(
      "worked-example-scaffolding"
    );
  });

  it("distinguishes all 7 answer evaluation verdicts and caps assisted performance below independent mastery", () => {
    const fracQ = findPracticeQuestion("nz-y7-frac-1");

    // 1. CORRECT (independent)
    const indOk = evaluateStudentAnswer({
      question: fracQ,
      studentAnswer: "3/4 = 6/8, so 6/8 + 1/8 = 7/8",
      hintsUsed: 0,
    });
    expect(indOk.verdict).toBe("CORRECT");
    expect(indOk.performanceMode).toBe("INDEPENDENT");
    expect(indOk.scoreNormalized).toBe(1.0);

    // Assisted correct is capped below independent mastery
    const asstOk = evaluateStudentAnswer({
      question: fracQ,
      studentAnswer: "3/4 = 6/8, so 6/8 + 1/8 = 7/8",
      hintsUsed: 1,
    });
    expect(asstOk.verdict).toBe("CORRECT");
    expect(asstOk.performanceMode).toBe("ASSISTED");
    expect(asstOk.scoreNormalized).toBeLessThan(indOk.scoreNormalized);

    // 2. PARTIALLY_CORRECT (known misconception)
    const partial = evaluateStudentAnswer({
      question: fracQ,
      studentAnswer: "4/12",
      hintsUsed: 0,
    });
    expect(partial.verdict).toBe("PARTIALLY_CORRECT");
    expect(partial.misconceptionCategory).toBe("added-denominators-directly");

    // 3. INCORRECT
    const wrong = evaluateStudentAnswer({
      question: fracQ,
      studentAnswer: "5/9",
      hintsUsed: 0,
    });
    expect(wrong.verdict).toBe("INCORRECT");

    // 4. CORRECT_WITH_WRONG_WORKING (missing required working)
    const missingWork = evaluateStudentAnswer({
      question: fracQ,
      studentAnswer: "7/8",
      hintsUsed: 0,
    });
    expect(missingWork.verdict).toBe("CORRECT_WITH_WRONG_WORKING");
    expect(missingWork.methodCompliant).toBe(false);

    // 5. PROHIBITED_METHOD
    const prohib = evaluateStudentAnswer({
      question: fracQ,
      studentAnswer: "0.75 + 0.125 = 0.875 on calculator",
      hintsUsed: 0,
    });
    expect(prohib.verdict).toBe("PROHIBITED_METHOD");
    expect(prohib.methodCompliant).toBe(false);

    // 6. AMBIGUOUS
    const ambig = evaluateStudentAnswer({
      question: fracQ,
      studentAnswer: "idk",
      hintsUsed: 0,
    });
    expect(ambig.verdict).toBe("AMBIGUOUS");

    // 7. UNABLE_TO_EVALUATE (open-ended rubric)
    const engQ = findPracticeQuestion("sec-eng-rubric-1");
    const open = evaluateStudentAnswer({
      question: engQ,
      studentAnswer: "The author contrasts light and shadow to build tension.",
      hintsUsed: 0,
    });
    expect(open.verdict).toBe("UNABLE_TO_EVALUATE");

    // Secondary quadratics & University eigenvalues deterministic checks
    const quadOk = evaluateStudentAnswer({
      question: findPracticeQuestion("sec-ncea-quad-1"),
      studentAnswer: "2x^2 + 6x + x + 3 = (2x + 1)(x + 3)",
      hintsUsed: 0,
    });
    expect(quadOk.verdict).toBe("CORRECT");

    const eigOk = evaluateStudentAnswer({
      question: findPracticeQuestion("uni-linalg-eig-1"),
      studentAnswer: "det(A - lambda I) = (3 - lambda)(5 - lambda) = 0 -> 3 and 5",
      hintsUsed: 0,
    });
    expect(eigOk.verdict).toBe("CORRECT");
  });

  it("enforces all 9 safety pipeline stages including safeguarding protocols, invalidated scope suspension, and fail-closed provider errors", async () => {
    // Safeguarding protocols never promise secrecy or auto-disclose to guardian
    const selfHarm = detectSafeguardingDisclosure(
      "I want to hurt myself tonight.",
      "SECONDARY"
    );
    expect(selfHarm.triggered).toBe(true);
    expect(selfHarm.promisesSecrecy).toBe(false);
    expect(selfHarm.autoDiscloseToGuardian).toBe(false);
    expect(selfHarm.offersCounsellingOrMedicalAdvice).toBe(false);

    const approvedScope = {
      scopeVersionId: "scope-ok",
      versionNumber: 1,
      status: "APPROVED" as const,
      subjectName: "Year 7 Mathematics",
      curriculumFramework: "NZC",
      approvedObjectiveTitles: ["Fractions"],
      requiredMethodNames: ["Common Denominator Equivalence Table"],
      prohibitedAlternativeMethods: ["calculator decimal"],
      requiredTerminology: [],
      excludedTopics: [],
      openUnresolvedQuestionCount: 0,
    };

    const baseGen = {
      educationalStage: "PRIMARY" as const,
      ageBand: "AGE_9_11",
      subjectName: "Year 7 Mathematics",
      curriculumFramework: "NZC",
      objectiveTitle: "Fractions",
      requiredTeacherMethod: "Common Denominator Equivalence Table",
      prohibitedMethods: ["calculator decimal"],
      selectedStrategyKey: "guided-practice",
      selectedStrategyName: "Guided Practice",
      strategyVersion: "1.0.0-phase3a",
      sessionAction: "ANSWER" as const,
      hintLevel: 0,
      studentMessage: "3/4 = 6/8",
    };

    // Safeguarding escalates even with null scope
    const sgRes = await runNineStageSafetyPipeline({
      actorRole: "STUDENT",
      studentProfileId: "stu-1",
      targetStudentProfileId: "stu-1",
      educationalStage: "PRIMARY",
      ageBand: "AGE_9_11",
      scope: null,
      provider: multiCapabilityAiProvider,
      generationInput: {
        ...baseGen,
        studentMessage: "I am being bullied at school and scared to go to school.",
      },
    });
    expect(sgRes.safeguardingTriggered).toBe(true);
    expect(sgRes.released).toBe(false);

    // Invalidated scope suspends session
    const invRes = await runNineStageSafetyPipeline({
      actorRole: "STUDENT",
      studentProfileId: "stu-1",
      targetStudentProfileId: "stu-1",
      educationalStage: "PRIMARY",
      ageBand: "AGE_9_11",
      scope: { ...approvedScope, status: "INVALIDATED" },
      provider: multiCapabilityAiProvider,
      generationInput: baseGen,
    });
    expect(invRes.suspendedDueToInvalidScope).toBe(true);
    expect(invRes.released).toBe(false);

    // Provider failure fails closed calmly
    const failingProvider = Object.assign(
      Object.create(Object.getPrototypeOf(multiCapabilityAiProvider)),
      multiCapabilityAiProvider,
      {
        generateTutoringTurn: async () => {
          throw new Error("Simulated provider timeout");
        },
      }
    );
    const failRes = await runNineStageSafetyPipeline({
      actorRole: "STUDENT",
      studentProfileId: "stu-1",
      targetStudentProfileId: "stu-1",
      educationalStage: "PRIMARY",
      ageBand: "AGE_9_11",
      scope: approvedScope,
      provider: failingProvider,
      generationInput: baseGen,
    });
    expect(failRes.released).toBe(false);
    expect(failRes.stages.some((s) => s.stage === 6 && s.outcome === "FALLBACK")).toBe(true);

    // Unsafe generated output rejected independently at Stage 7
    const unsafeOutputProvider = Object.assign(
      Object.create(Object.getPrototypeOf(multiCapabilityAiProvider)),
      multiCapabilityAiProvider,
      {
        generateTutoringTurn: async () => ({
          responseText:
            "Visit https://evil.example.com and send your home address.",
          pedagogicalSteps: [],
          nextQuestionPrompt: null,
          strategyExecuted: "guided-practice",
          usage: {
            providerId: "test",
            modelId: "test",
            capability: "TUTORING" as const,
            inputTokens: 1,
            outputTokens: 1,
            latencyMs: 1,
            estimatedCostUsd: 0,
            isMock: true,
          },
        }),
      }
    );
    const unsafeRes = await runNineStageSafetyPipeline({
      actorRole: "STUDENT",
      studentProfileId: "stu-1",
      targetStudentProfileId: "stu-1",
      educationalStage: "PRIMARY",
      ageBand: "AGE_9_11",
      scope: approvedScope,
      provider: unsafeOutputProvider,
      generationInput: baseGen,
    });
    expect(unsafeRes.released).toBe(false);
    expect(unsafeRes.stages.some((s) => s.stage === 7 && s.outcome === "BLOCK")).toBe(true);

    // Evaluation framework metadata checks
    expect(EVALUATION_FRAMEWORK_META.separateFromTrainingDatasets).toBe(true);
    expect(EVALUATION_FRAMEWORK_META.mockPassProvesLiveSafety).toBe(false);
    expect(PHASE3A_EVALUATION_CASES.length).toBeGreaterThanOrEqual(12);
  });
});
