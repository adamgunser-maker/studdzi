import { beforeEach, describe, expect, it } from "vitest";
import { evaluateReferenceAnswer } from "@/modules/tutor/reference-answer-evaluator";
import { requestProgressiveHint, resetHintStateForTesting } from "@/modules/tutor/progressive-hint-engine";

describe("Founder workspace reference evidence", () => {
  beforeEach(() => resetHintStateForTesting());
  it("evaluates the displayed fraction instead of falling back to a different question", () => {
    const result = evaluateReferenceAnswer({
      studentProfileId: "isolated-reference-maths",
      questionId: "maths-3-8-decimal-pct",
      studentAnswer: "3 ÷ 8 = 0.375, then 0.375 × 100 = 37.5%",
      hintsUsed: 0,
    });
    expect(result?.verdict).toBe("CORRECT");
    expect(result?.questionId).toBe("maths-3-8-decimal-pct");
    expect(result?.performanceMode).toBe("INDEPENDENT");
  });
  it("never turns hint-assisted reference evidence into independent mastery", () => {
    const studentProfileId = "isolated-reference-assisted";
    requestProgressiveHint({ studentProfileId, questionId: "english-lost-photograph" });
    const result = evaluateReferenceAnswer({
      studentProfileId,
      questionId: "english-lost-photograph",
      studentAnswer: "'People laughing in the sun' makes the beach feel warm and joyful.",
      hintsUsed: 0,
    });
    expect(result?.verdict).toBe("CORRECT");
    expect(result?.performanceMode).toBe("ASSISTED");
    expect(result!.scoreNormalized).toBeLessThanOrEqual(0.72);
  });
  it("does not use the reference evaluator for unrelated curriculum items", () => {
    expect(evaluateReferenceAnswer({
      studentProfileId: "isolated-reference-other",
      questionId: "nz-y7-frac-1",
      studentAnswer: "7/8",
      hintsUsed: 0,
    })).toBeNull();
  });
  it("keeps other students' hints when a fictional profile is reset", () => {
    const questionId = "maths-3-8-decimal-pct";
    for (const studentProfileId of ["isolated-reset-a", "isolated-reset-b"]) {
      requestProgressiveHint({ studentProfileId, questionId });
    }
    resetHintStateForTesting("isolated-reset-a", questionId);
    expect(requestProgressiveHint({ studentProfileId: "isolated-reset-a", questionId }).hintTier).toBe(1);
    expect(requestProgressiveHint({ studentProfileId: "isolated-reset-b", questionId }).status).toBe("ENGAGEMENT_REQUIRED");
  });
});
