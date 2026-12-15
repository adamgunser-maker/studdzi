import { describe, it, expect } from "vitest";
import {
  analyseHandwrittenWorkingsPhoto,
  CONTROLLED_CONVERSATIONAL_MODEL_CONFIG,
  estimateConversationalSessionCost,
  generateControlledTutorReply,
  isLiveTextVisionAuthorised,
} from "@/modules/tutor/controlled-conversational-adapter";
import {
  ENGLISH_PROGRESSION_QUEUE,
  getExerciseForSubject,
  MATHS_PROGRESSION_QUEUE,
} from "@/modules/tutor/conversation-engine";

describe("Phase 6C.2 — Simplified Conversational Tutor, Controlled Model & Progression", () => {
  it("uses current OpenAI gpt-6.1-sol default and keeps live text/vision hard-blocked OFF by default", () => {
    const prev = process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    delete process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    try {
      expect(CONTROLLED_CONVERSATIONAL_MODEL_CONFIG.textModel).toBe("gpt-6.1-sol");
      expect(CONTROLLED_CONVERSATIONAL_MODEL_CONFIG.visionModel).toBe("gpt-6.1-sol");
      expect(isLiveTextVisionAuthorised()).toBe(false);
    } finally {
      if (prev !== undefined) process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED = prev;
    }
  });

  it("estimates representative tutoring conversation + handwritten photo costs transparently", () => {
    const est = estimateConversationalSessionCost(12, 2);
    expect(est.costBasis).toBe("ESTIMATED");
    expect(est.estimatedTextCostUsd).toBeGreaterThan(0);
    expect(est.estimatedVisionCostUsd).toBeGreaterThan(0);
    expect(est.estimatedTotalSessionUsd).toBeCloseTo(
      est.estimatedTextCostUsd + est.estimatedVisionCostUsd,
      5
    );
  });

  it("generates safe controlled local replies without paid calls and asks for clarification on unreadable photos", async () => {
    const reply = await generateControlledTutorReply({
      subject: "mathematics",
      studentMessage: "Why isn't 3/8 equal to 0.38?",
      questionPrompt: "Write 3/8 as a decimal and percentage.",
      requiredTeacherMethod: "Divide numerator by denominator, then multiply by 100",
      orchestrationFeedback: "Divide 3 by 8 first rather than placing 3 and 8 side by side.",
      selectedStrategyName: "Dual Coding Visual-Verbal",
      strategyAdapted: true,
      nextExercisePrompt: null,
      recentHistory: [],
    });
    expect(reply.screenedSafe).toBe(true);
    expect(reply.providerMode).toBe("CONTROLLED_LOCAL_FALLBACK");
    expect(reply.replyText).toContain("3 by 8");

    const unclearPhoto = await analyseHandwrittenWorkingsPhoto({
      imageDataUrl: "data:image/png;base64,iVBORw0KGgo=",
      questionPrompt: "Write 3/8 as a decimal and percentage.",
    });
    expect(unclearPhoto.clarificationRequired).toBe(true);
    expect(unclearPhoto.clarificationPrompt).toContain("guess");
  });

  it("provides automatic validated fresh-exercise progression queues for Maths and English", () => {
    expect(MATHS_PROGRESSION_QUEUE.length).toBeGreaterThanOrEqual(4);
    expect(ENGLISH_PROGRESSION_QUEUE.length).toBeGreaterThanOrEqual(2);
    expect(getExerciseForSubject("mathematics", 0).questionId).toBe("maths-3-8-decimal-pct");
    expect(getExerciseForSubject("mathematics", 1).questionId).toBe("nz-y7-frac-1");
    expect(getExerciseForSubject("english", 0).questionId).toBe("english-lost-photograph");
    expect(getExerciseForSubject("english", 1).questionId).toBe("sec-eng-rubric-1");
  });
});
