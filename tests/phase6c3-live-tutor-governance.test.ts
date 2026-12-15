import { describe, it, expect } from "vitest";
import {
  getVerifiedModelPricing,
  isFounderEmailAuthorisedForLiveTutor,
  SPENDING_LIMITS,
  SpendingLimitExceededError,
  VERIFIED_OPENAI_PRICING,
} from "@/lib/ai/pricing-and-spending";
import {
  buildManagedConversationContext,
  estimateConversationalSessionCost,
  generateControlledTutorReply,
  getConfiguredTutorModelId,
  isLiveTextVisionAuthorised,
} from "@/modules/tutor/controlled-conversational-adapter";

describe("Phase 6C.3 — Live Intelligent Tutor Governance, Pricing & Memory", () => {
  it("verifies official OpenAI Standard pricing for gpt-6.1-sol and fails closed on unknown models", () => {
    const sol = getVerifiedModelPricing("gpt-6.1-sol");
    expect(sol.inputPer1MUsd).toBe(2.0);
    expect(sol.outputPer1MUsd).toBe(10.0);
    expect(sol.cachedInputPer1MUsd).toBe(0.1);
    expect(sol.supportsVision).toBe(true);
    expect(VERIFIED_OPENAI_PRICING["gpt-6-luna"].inputPer1MUsd).toBe(0.1);
    expect(VERIFIED_OPENAI_PRICING["gpt-6.1-terra"].inputPer1MUsd).toBe(1.0);
    expect(() => getVerifiedModelPricing("gpt-unknown-model-999")).toThrow(
      SpendingLimitExceededError
    );
  });

  it("enforces exact Phase 6C.3 spending ceilings without altering the US$2.00 cap", () => {
    expect(SPENDING_LIMITS.maxPhase3bTotalUsd).toBe(2.0);
    expect(SPENDING_LIMITS.maxPhase6c3AdditionalUsd).toBe(0.5);
    expect(SPENDING_LIMITS.maxPhase6c3CumulativeCeilingUsd).toBe(0.741523);
    expect(SPENDING_LIMITS.maxConcurrency).toBe(1);
    expect(SPENDING_LIMITS.maxPhase6c3RequestsPerConversation).toBe(40);
    expect(SPENDING_LIMITS.maxPhase6c3VisionImagesPerConversation).toBe(10);
  });

  it("restricts live mode strictly to the explicitly authorised founder email and respects kill switch", () => {
    const prevApproved = process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    const prevAllowed = process.env.STUDDZI_LIVE_TEXT_VISION_ALLOWED_EMAILS;
    const prevKill = process.env.STUDDZI_LIVE_TEXT_VISION_KILL_SWITCH;
    const prevModel = process.env.STUDDZI_LIVE_TUTOR_MODEL;
    const prevKey = process.env.OPENAI_API_KEY;
    try {
      process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED = "true";
      process.env.STUDDZI_LIVE_TEXT_VISION_ALLOWED_EMAILS = "maya.synthetic@studdzi.demo";
      process.env.STUDDZI_LIVE_TEXT_VISION_KILL_SWITCH = "false";
      process.env.STUDDZI_LIVE_TUTOR_MODEL = "gpt-6.1-sol";
      process.env.OPENAI_API_KEY = "sk-test-placeholder";

      expect(getConfiguredTutorModelId()).toBe("gpt-6.1-sol");
      expect(isFounderEmailAuthorisedForLiveTutor("maya.synthetic@studdzi.demo")).toBe(true);
      expect(isFounderEmailAuthorisedForLiveTutor("leo.synthetic@studdzi.demo")).toBe(false);
      expect(isLiveTextVisionAuthorised("maya.synthetic@studdzi.demo")).toBe(true);
      expect(isLiveTextVisionAuthorised("leo.synthetic@studdzi.demo")).toBe(false);

      // Kill switch immediately blocks even the authorised founder account
      process.env.STUDDZI_LIVE_TEXT_VISION_KILL_SWITCH = "true";
      expect(isLiveTextVisionAuthorised("maya.synthetic@studdzi.demo")).toBe(false);

      // Unverified model fails closed
      process.env.STUDDZI_LIVE_TEXT_VISION_KILL_SWITCH = "false";
      process.env.STUDDZI_LIVE_TUTOR_MODEL = "unverified-model-id";
      expect(isLiveTextVisionAuthorised("maya.synthetic@studdzi.demo")).toBe(false);
    } finally {
      if (prevApproved === undefined) delete process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
      else process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED = prevApproved;
      if (prevAllowed === undefined) delete process.env.STUDDZI_LIVE_TEXT_VISION_ALLOWED_EMAILS;
      else process.env.STUDDZI_LIVE_TEXT_VISION_ALLOWED_EMAILS = prevAllowed;
      if (prevKill === undefined) delete process.env.STUDDZI_LIVE_TEXT_VISION_KILL_SWITCH;
      else process.env.STUDDZI_LIVE_TEXT_VISION_KILL_SWITCH = prevKill;
      if (prevModel === undefined) delete process.env.STUDDZI_LIVE_TUTOR_MODEL;
      else process.env.STUDDZI_LIVE_TUTOR_MODEL = prevModel;
      if (prevKey === undefined) delete process.env.OPENAI_API_KEY;
      else process.env.OPENAI_API_KEY = prevKey;
    }
  });

  it("compacts older turns into a token-bounded educational memory summary while preserving the latest 10 turns", () => {
    const history = Array.from({ length: 16 }, (_, idx) => ({
      role: (idx % 2 === 0 ? "STUDENT" : "TUTOR") as "STUDENT" | "TUTOR",
      content: `Turn ${idx + 1}: working through converting 3/8 to decimal and percentage.`,
    }));
    const ctx = buildManagedConversationContext(history, 10);
    expect(ctx.recentTurns).toHaveLength(10);
    expect(ctx.recentTurns[0].content).toContain("Turn 7");
    expect(ctx.earlierSummary).toContain("6 prior messages compacted");
    expect(ctx.estimatedTokens).toBeGreaterThan(0);
    expect(ctx.estimatedTokens).toBeLessThan(1_000);
  });

  it("surfaces explicit fallbackReason when live mode is disabled and calculates verified session cost", async () => {
    const prevApproved = process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    delete process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    try {
      const reply = await generateControlledTutorReply({
        actorEmail: "maya.synthetic@studdzi.demo",
        conversationId: "conv-test-1",
        subject: "mathematics",
        studentMessage: "Can you explain 3/8 another way?",
        questionPrompt: "Write 3/8 as a decimal and percentage.",
        requiredTeacherMethod: "Divide numerator by denominator, then multiply by 100",
        orchestrationFeedback: "Try dividing 3 by 8 step by step.",
        selectedStrategyName: "Dual Coding",
        strategyAdapted: true,
        recentHistory: [],
      });
      expect(reply.providerMode).toBe("CONTROLLED_LOCAL_FALLBACK");
      expect(reply.fallbackReason).toBe("LIVE_MODE_DISABLED");

      const est = estimateConversationalSessionCost(12, 2, "gpt-6.1-sol");
      expect(est.textModel).toBe("gpt-6.1-sol");
      expect(est.estimatedTotalSessionUsd).toBeGreaterThan(0);
      expect(est.estimatedTotalSessionUsd).toBeLessThan(0.1);
    } finally {
      if (prevApproved !== undefined) {
        process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED = prevApproved;
      }
    }
  });
});
