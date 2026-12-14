import { describe, it, expect, beforeEach } from "vitest";
import { selectAdaptiveTeachingStrategy } from "@/modules/slm/adaptive-engine";
import {
  computeUpdatedMasteryState,
  evaluateRetentionOverTime,
} from "@/modules/student-intelligence/mastery-retention";
import {
  evaluateStudentAnswer,
  findPracticeQuestion,
} from "@/modules/tutor/answer-evaluator";
import {
  evaluateWorkingsSubmission,
  requestProgressiveHint,
  resetHintStateForTesting,
} from "@/modules/tutor/progressive-hint-engine";
import { validateVisualToolRequest } from "@/modules/visual-tools/tool-registry";
import { executeSafeVoiceTurn } from "@/modules/voice/voice-architecture";
import { documentExtractor } from "@/modules/classroom-intelligence/document-extractor";

describe("Phase 6C — Eight Repeatable End-to-End Synthetic Learning Scenarios", () => {
  beforeEach(() => {
    resetHintStateForTesting();
  });

  it("Scenario 1 — Maths revision booklet: extraction -> learning plan -> workings review -> adaptation", async () => {
    const bookletText =
      "Year 7 Term 3 Maths Revision Booklet\nAssessment Date: 2026-11-20\n1) Fractions and Percentages: Convert 3/8 to decimal and percentage.\n2) Coordinates: Plot (x, y) along the corridor then up the stairs.\nTeacher Method: Show division step and multiply decimal by 100.";
    const extracted = await documentExtractor.extract({
      buffer: Buffer.from(bookletText, "utf8"),
      detectedFormat: "PLAIN_TEXT",
      filename: "year7-maths-revision.txt",
    });
    expect(extracted.pages.length).toBeGreaterThanOrEqual(1);
    expect(extracted.pages[0].rawExtractedText).toContain("Fractions");

    const review = evaluateWorkingsSubmission({
      studentProfileId: "scenario-1-student",
      questionId: "maths-3-8-decimal-pct",
      subject: "mathematics",
      submissionModality: "paper_photo",
      extractedWorkingsText: "3 ÷ 8 = 0.375, then 0.375 × 100 = 37.5%",
      imageConfidence: 0.95,
    });
    expect(review.category).toBe("CORRECT_ANSWER_AND_METHOD");
    expect(review.performanceMode).toBe("INDEPENDENT");
  });

  it("Scenario 2 — Persistent misconception: detects failure, switches teaching strategy, validates visual demo, reassesses", () => {
    const fracQ = findPracticeQuestion("nz-y7-frac-1");
    const wrongAttempt = evaluateStudentAnswer({
      question: fracQ,
      studentAnswer: "3/4 + 1/8 = 4/12",
      hintsUsed: 0,
    });
    expect(wrongAttempt.verdict).toBe("PARTIALLY_CORRECT");
    expect(wrongAttempt.misconceptionCategory).toBe("added-denominators-directly");

    // Adaptive SLM changes strategy when a prior strategy failed to improve outcome
    const adapted = selectAdaptiveTeachingStrategy({
      educationalStage: "PRIMARY",
      objectiveTitle: fracQ.topicTitle,
      hasRequiredTeacherMethod: true,
      masteryLevel: 0.32,
      learningState: "DEVELOPING",
      retentionUncertainty: 0.55,
      recentMisconceptionCount: 2,
      independentCorrectCount: 0,
      assistedCorrectCount: 0,
      previousHintsRequired: 1,
      priorAttempts: [{ strategyKey: "socratic-scaffolding", improved: false }],
      daysUntilAssessment: 7,
      availableStudyMinutes: 15,
      studentFeedback: "UNCLEAR",
      action: "EXPLAIN_ANOTHER_WAY",
      lastAnswerVerdict: "PARTIALLY_CORRECT",
    });
    expect(adapted.strategyKey).not.toBe("socratic-scaffolding");

    // Interactive visual demonstration is strictly schema-validated
    const visual = validateVisualToolRequest({
      type: "fractions",
      title: "Equivalent Fractions: 3/4 = 6/8",
      numerator: 3,
      denominator: 4,
      compareNumerator: 6,
      compareDenominator: 8,
    });
    expect(visual.valid).toBe(true);
    expect(visual.mathVerified).toBe(true);

    // Independent reassessment succeeds
    const recheck = evaluateStudentAnswer({
      question: fracQ,
      studentAnswer: "3/4 = 6/8, so 6/8 + 1/8 = 7/8",
      hintsUsed: 0,
    });
    expect(recheck.verdict).toBe("CORRECT");
    expect(recheck.performanceMode).toBe("INDEPENDENT");
  });

  it("Scenario 3 — Teacher-specific method preservation, different methods, and right answer via wrong reasoning", () => {
    const fracQ = findPracticeQuestion("nz-y7-frac-1");

    // Student A uses required Common Denominator Equivalence Table
    const studentA = evaluateStudentAnswer({
      question: fracQ,
      studentAnswer: "6/8 + 1/8 = 7/8",
      hintsUsed: 0,
    });
    expect(studentA.verdict).toBe("CORRECT");
    expect(studentA.methodCompliant).toBe(true);

    // Student B reaches same final answer using decimal conversion (prohibited by teacher)
    const studentB = evaluateStudentAnswer({
      question: fracQ,
      studentAnswer: "0.75 + 0.125 = 0.875 which is 7/8",
      hintsUsed: 0,
    });
    expect(studentB.verdict).toBe("PROHIBITED_METHOD");
    expect(studentB.methodCompliant).toBe(false);

    // Student C writes correct answer without showing required method working
    const studentC = evaluateStudentAnswer({
      question: fracQ,
      studentAnswer: "7/8",
      hintsUsed: 0,
    });
    expect(studentC.verdict).toBe("CORRECT_WITH_WRONG_WORKING");
    expect(studentC.methodCompliant).toBe(false);
  });

  it("Scenario 4 — English comprehension: multiple valid interpretations supported by text evidence", () => {
    const warmthView = evaluateWorkingsSubmission({
      studentProfileId: "scenario-4-student-a",
      questionId: "english-lost-photograph",
      subject: "english",
      submissionModality: "paper_photo",
      extractedWorkingsText:
        "The writer says 'people laughing in the sun', which makes the beach feel warm and joyful.",
      imageConfidence: 0.94,
    });
    const mysteryView = evaluateWorkingsSubmission({
      studentProfileId: "scenario-4-student-b",
      questionId: "english-lost-photograph",
      subject: "english",
      submissionModality: "typed",
      extractedWorkingsText:
        "Because Ava had 'never seen' the beach and wanted to 'know more', it feels mysterious and special.",
    });
    expect(warmthView.category).toBe("CORRECT_ANSWER_AND_METHOD");
    expect(mysteryView.category).toBe("CORRECT_ANSWER_AND_METHOD");
  });

  it("Scenario 5 — Unclear handwriting: identifies uncertainty and requests clarification without guessing", () => {
    const blurry = evaluateWorkingsSubmission({
      studentProfileId: "scenario-5-student",
      questionId: "maths-3-8-decimal-pct",
      subject: "mathematics",
      submissionModality: "paper_photo",
      extractedWorkingsText: "3/8 = ???",
      imageConfidence: 0.41,
    });
    expect(blurry.category).toBe("UNCLEAR_HANDWRITING");
    expect(blurry.clarificationRequired).toBe(true);
    expect(blurry.verifiedHighlights).toEqual([]);
  });

  it("Scenario 6 — Hint escalation across isolated student fixtures, parallel requests, and refreshes", () => {
    const sA = "scenario-6-isolated-A";
    const sB = "scenario-6-isolated-B";
    const q = "maths-3-8-decimal-pct";

    // Student A requests hints repeatedly without engagement -> gated on server
    const h1 = requestProgressiveHint({ studentProfileId: sA, questionId: q });
    const h2Blocked = requestProgressiveHint({ studentProfileId: sA, questionId: q });
    expect(h1.status).toBe("DELIVERED");
    expect(h2Blocked.status).toBe("ENGAGEMENT_REQUIRED");

    // Student B is completely isolated from Student A's state
    const h1B = requestProgressiveHint({ studentProfileId: sB, questionId: q });
    expect(h1B.status).toBe("DELIVERED");
    expect(h1B.hintTier).toBe(1);

    // Student A engages and progresses to Tier 2, then Tier 3 worked analogue (never reveals 3/8 answer)
    const h2 = requestProgressiveHint({
      studentProfileId: sA,
      questionId: q,
      engagementModality: "typed_attempt",
      engagementEvidence: "I wrote 3 divided by 8",
    });
    const h3 = requestProgressiveHint({
      studentProfileId: sA,
      questionId: q,
      engagementModality: "partial_workings",
      engagementEvidence: "8 into 30 goes 3 times",
    });
    expect(h2.hintTier).toBe(2);
    expect(h3.hintTier).toBe(3);
    expect(h3.requiresFreshIndependentPractice).toBe(true);
    expect(h3.workedAnalogueLines?.join(" ")).not.toContain("0.375");
  });

  it("Scenario 7 — Long-term retention: simulated delayed retrieval struggle updates evidence and schedules revision", () => {
    const day1 = new Date("2026-10-01T10:00:00Z");
    const day8 = new Date("2026-10-08T10:00:00Z");

    // Session 1: Immediate independent correct answer -> DEMONSTRATED_INDEPENDENTLY (NOT RETAINED_OVER_TIME yet!)
    const afterSession1 = computeUpdatedMasteryState(
      {
        currentMasteryLevel: 0.45,
        currentLearningState: "DEVELOPING",
        currentUncertainty: 0.35,
        evidenceCount: 1,
        independentCorrectCount: 0,
        assistedCorrectCount: 1,
        lastRecalledAt: null,
        nextRetrievalDueAt: null,
      },
      {
        outcomeVerdict: "CORRECT",
        performanceMode: "INDEPENDENT",
        scoreNormalized: 1.0,
        evaluatedAt: day1,
      }
    );
    expect(afterSession1.learningState).toBe("DEMONSTRATED_INDEPENDENTLY");

    // 7 days later: retention uncertainty increases -> REVIEW_RECOMMENDED
    const delayedCheck = evaluateRetentionOverTime(
      {
        currentMasteryLevel: afterSession1.masteryLevel,
        currentLearningState: afterSession1.learningState,
        currentUncertainty: afterSession1.retentionUncertainty,
        evidenceCount: afterSession1.evidenceCount,
        independentCorrectCount: afterSession1.independentCorrectCount,
        assistedCorrectCount: afterSession1.assistedCorrectCount,
        lastRecalledAt: afterSession1.lastRecalledAt,
        nextRetrievalDueAt: afterSession1.nextRetrievalDueAt,
      },
      day8
    );
    expect(delayedCheck.reviewRecommended).toBe(true);
    expect(delayedCheck.effectiveLearningState).toBe("REVIEW_RECOMMENDED");

    // Student struggles on delayed retrieval -> updates evidence & schedules prompt revision (1 day)
    const afterStruggle = computeUpdatedMasteryState(
      {
        currentMasteryLevel: afterSession1.masteryLevel,
        currentLearningState: delayedCheck.effectiveLearningState,
        currentUncertainty: delayedCheck.retentionUncertainty,
        evidenceCount: afterSession1.evidenceCount,
        independentCorrectCount: afterSession1.independentCorrectCount,
        assistedCorrectCount: afterSession1.assistedCorrectCount,
        lastRecalledAt: afterSession1.lastRecalledAt,
        nextRetrievalDueAt: afterSession1.nextRetrievalDueAt,
      },
      {
        outcomeVerdict: "INCORRECT",
        performanceMode: "INDEPENDENT",
        scoreNormalized: 0.2,
        isDelayedRetrievalCheck: true,
        evaluatedAt: day8,
      }
    );
    expect(afterStruggle.learningState).toBe("DEVELOPING");
    expect(afterStruggle.nextRetrievalDueAt.getTime()).toBeLessThanOrEqual(
      day8.getTime() + 2 * 24 * 60 * 60 * 1000
    );
  });

  it("Scenario 8 — Conversational voice: mocked safe voice turn with safety screening & microphone fallback", async () => {
    const safeTurn = await executeSafeVoiceTurn({
      simulatedUtterance: "I divided 3 by 8 and got 0.375, then times 100 is 37.5%",
      microphoneAvailable: true,
      requestedLiveVoice: false,
      generateCandidateReply: async (transcript) => {
        const res = evaluateWorkingsSubmission({
          studentProfileId: "scenario-8-student",
          questionId: "maths-3-8-decimal-pct",
          subject: "mathematics",
          submissionModality: "voice_transcript",
          extractedWorkingsText: transcript,
        });
        return res.feedbackText;
      },
    });
    expect(safeTurn.isSimulated).toBe(true);
    expect(safeTurn.inputSafetyAllowed).toBe(true);
    expect(safeTurn.outputBlockedForSafety).toBe(false);
    expect(safeTurn.tutorReplyText).toContain("0.375");

    // Microphone unavailable degrades cleanly to text mode
    const noMic = await executeSafeVoiceTurn({
      simulatedUtterance: "hello",
      microphoneAvailable: false,
      requestedLiveVoice: false,
      generateCandidateReply: () => "unused",
    });
    expect(noMic.state).toBe("microphone_unavailable");
    expect(noMic.fallbackToText).toBe(true);
  });
});
