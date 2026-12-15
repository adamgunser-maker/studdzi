import { describe, it, expect, beforeEach } from "vitest";
import { selectAdaptiveTeachingStrategy } from "@/modules/slm/adaptive-engine";
import {
  evaluateWorkingsSubmission,
  requestProgressiveHint,
  resetHintStateForTesting,
} from "@/modules/tutor/progressive-hint-engine";
import { executeSafeVoiceTurn } from "@/modules/voice/voice-architecture";
import { CONFIGURABLE_OPENAI_VOICE_PROFILES } from "@/modules/voice/openai-voice-adapter";

describe("Phase 6C.1 — Founder Experience & Integrated Conversational Orchestration", () => {
  beforeEach(() => {
    resetHintStateForTesting();
  });

  it("sets Coral as the provisional voice profile while preserving Sage and Alloy", () => {
    expect(CONFIGURABLE_OPENAI_VOICE_PROFILES.coral.id).toBe("coral");
    expect(CONFIGURABLE_OPENAI_VOICE_PROFILES.sage.id).toBe("sage");
    expect(CONFIGURABLE_OPENAI_VOICE_PROFILES.alloy.id).toBe("alloy");
  });

  it("connects Coral voice turns to adaptive misconception detection and strategy shifting (Maths)", async () => {
    // Step 12: Founder deliberately misunderstands 3/8 as 0.38
    const deliberateMisconception = await executeSafeVoiceTurn({
      simulatedUtterance: "I think 3/8 is 0.38 because 3 and 8 make 38",
      microphoneAvailable: true,
      requestedLiveVoice: false,
      voiceProfileId: "coral",
      generateCandidateReply: (transcript) => {
        const review = evaluateWorkingsSubmission({
          studentProfileId: "founder-6c1-maths",
          questionId: "maths-3-8-decimal-pct",
          subject: "mathematics",
          submissionModality: "voice_transcript",
          extractedWorkingsText: transcript,
        });
        expect(review.category).toBe("CONCEPTUAL_MISUNDERSTANDING");

        const slm = selectAdaptiveTeachingStrategy({
          educationalStage: "SECONDARY",
          objectiveTitle: "Fractions, Decimals and Percentages",
          hasRequiredTeacherMethod: true,
          masteryLevel: 0.35,
          learningState: "DEVELOPING",
          retentionUncertainty: 0.5,
          recentMisconceptionCount: 2,
          independentCorrectCount: 0,
          assistedCorrectCount: 0,
          previousHintsRequired: 1,
          priorAttempts: [{ strategyKey: "socratic-scaffolding", improved: false }],
          daysUntilAssessment: 10,
          availableStudyMinutes: 15,
          studentFeedback: "UNCLEAR",
          action: "EXPLAIN_ANOTHER_WAY",
          lastAnswerVerdict: "INCORRECT",
        });
        expect(slm.strategyKey).not.toBe("socratic-scaffolding");
        return `${review.feedbackText} Switching strategy to ${slm.strategyKey}.`;
      },
    });

    expect(deliberateMisconception.inputSafetyAllowed).toBe(true);
    expect(deliberateMisconception.outputBlockedForSafety).toBe(false);
    expect(deliberateMisconception.tutorReplyText).toContain("3 ÷ 8");
    expect(deliberateMisconception.tutorReplyText).toContain("Switching strategy");
  });

  it("supports the equivalent English conversational & evidence-based interpretation journey", async () => {
    // Student requests a hint first, then submits evidence-based interpretation
    const hint1 = requestProgressiveHint({
      studentProfileId: "founder-6c1-english",
      questionId: "english-lost-photograph",
    });
    expect(hint1.status).toBe("DELIVERED");

    const englishTurn = await executeSafeVoiceTurn({
      simulatedUtterance:
        "The phrase 'people laughing in the sun' makes the beach feel warm and welcoming.",
      microphoneAvailable: true,
      requestedLiveVoice: false,
      voiceProfileId: "coral",
      generateCandidateReply: (transcript) => {
        const review = evaluateWorkingsSubmission({
          studentProfileId: "founder-6c1-english",
          questionId: "english-lost-photograph",
          subject: "english",
          submissionModality: "voice_transcript",
          extractedWorkingsText: transcript,
        });
        expect(review.category).toBe("CORRECT_ANSWER_AND_METHOD");
        return review.feedbackText;
      },
    });

    expect(englishTurn.inputSafetyAllowed).toBe(true);
    expect(englishTurn.outputBlockedForSafety).toBe(false);
    expect(englishTurn.tutorReplyText.length).toBeGreaterThan(20);
  });
});
