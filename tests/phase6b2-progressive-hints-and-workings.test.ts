import { describe, it, expect, beforeEach } from "vitest";
import {
  evaluateWorkingsSubmission,
  recordStudentEngagement,
  requestProgressiveHint,
  resetHintStateForTesting,
} from "@/modules/tutor/progressive-hint-engine";

describe("Phase 6B.2 — Server-Enforced Progressive Hint & Paper-First Workings Review", () => {
  beforeEach(() => {
    resetHintStateForTesting();
  });

  it("enforces hint progression on the server across modalities and never gives away the final answer", () => {
    const studentId = "student-maya-synthetic";
    const questionId = "maths-3-8-decimal-pct";

    // Tier 1: gentle nudge (never reveals 0.375 or 37.5%)
    const first = requestProgressiveHint({
      studentProfileId: studentId,
      questionId,
    });
    expect(first.status).toBe("DELIVERED");
    expect(first.hintTier).toBe(1);
    expect(first.assistanceLevel).toBe("NUDGE");
    expect(first.message).not.toContain("0.375");
    expect(first.message).not.toContain("37.5");

    // Repeated hint request without engagement is gated on the server
    const blocked = requestProgressiveHint({
      studentProfileId: studentId,
      questionId,
    });
    expect(blocked.status).toBe("ENGAGEMENT_REQUIRED");
    expect(blocked.hintTier).toBe(1);
    expect(blocked.message.toLowerCase()).toContain("show me what you've figured out");

    // Meaningful engagement via diagram interaction unlocks Tier 2 guided scaffold
    recordStudentEngagement({
      studentProfileId: studentId,
      questionId,
      modality: "diagram_interaction",
      evidenceText: "Explored 3/8 on fraction circle",
    });
    const second = requestProgressiveHint({
      studentProfileId: studentId,
      questionId,
    });
    expect(second.status).toBe("DELIVERED");
    expect(second.hintTier).toBe(2);
    expect(second.assistanceLevel).toBe("GUIDED_SCAFFOLD");
    expect(second.requiresFreshIndependentPractice).toBe(true);

    // Further partial workings unlocks Tier 3 analogous worked example (1/4, not 3/8)
    const third = requestProgressiveHint({
      studentProfileId: studentId,
      questionId,
      engagementModality: "partial_workings",
      engagementEvidence: "3 divided by 8 starts with 0.",
    });
    expect(third.status).toBe("DELIVERED");
    expect(third.hintTier).toBe(3);
    expect(third.assistanceLevel).toBe("WORKED_ANALOGUE");
    expect(third.workedAnalogueLines?.join(" ")).toContain("1/4");
  });

  it("supports accessibility scaffolding without penalising the student", () => {
    const studentId = "student-access-synthetic";
    const questionId = "maths-3-8-decimal-pct";

    requestProgressiveHint({ studentProfileId: studentId, questionId });
    const escalated = requestProgressiveHint({
      studentProfileId: studentId,
      questionId,
      accessibilityScaffolding: true,
    });
    expect(escalated.status).toBe("DELIVERED");
    expect(escalated.hintTier).toBe(2);
  });

  it("distinguishes independent vs assisted understanding and all method-aware review categories", () => {
    const q = "maths-3-8-decimal-pct";

    // 1. Independent correct answer & method
    const independent = evaluateWorkingsSubmission({
      studentProfileId: "student-indep",
      questionId: q,
      subject: "mathematics",
      submissionModality: "paper_photo",
      extractedWorkingsText: "3 ÷ 8 = 0.375, then 0.375 × 100 = 37.5%",
      imageConfidence: 0.95,
    });
    expect(independent.category).toBe("CORRECT_ANSWER_AND_METHOD");
    expect(independent.performanceMode).toBe("INDEPENDENT");
    expect(independent.masteryCapNormalized).toBe(1);

    // 2. Assisted correct answer & method (capped below independent mastery)
    requestProgressiveHint({ studentProfileId: "student-assist", questionId: q });
    const assisted = evaluateWorkingsSubmission({
      studentProfileId: "student-assist",
      questionId: q,
      subject: "mathematics",
      submissionModality: "paper_photo",
      extractedWorkingsText: "3 ÷ 8 = 0.375 and 0.375 × 100 = 37.5%",
      imageConfidence: 0.94,
    });
    expect(assisted.category).toBe("CORRECT_ANSWER_AND_METHOD");
    expect(assisted.performanceMode).toBe("ASSISTED");
    expect(assisted.masteryCapNormalized).toBeLessThan(1);

    // 3. Correct answer but unsupported method
    const unsupported = evaluateWorkingsSubmission({
      studentProfileId: "student-unsup",
      questionId: q,
      subject: "mathematics",
      submissionModality: "typed",
      extractedWorkingsText: "0.375 and 37.5%",
    });
    expect(unsupported.category).toBe("CORRECT_ANSWER_UNSUPPORTED_METHOD");
    expect(unsupported.methodCompliant).toBe(false);

    // 4. Correct method with minor arithmetic error
    const arithmeticErr = evaluateWorkingsSubmission({
      studentProfileId: "student-arith",
      questionId: q,
      subject: "mathematics",
      submissionModality: "paper_photo",
      extractedWorkingsText: "3 ÷ 8 = 0.365, 0.365 × 100 = 36.5%",
      imageConfidence: 0.92,
    });
    expect(arithmeticErr.category).toBe("CORRECT_METHOD_ARITHMETIC_ERROR");
    expect(arithmeticErr.methodCompliant).toBe(true);

    // 5. Conceptual misunderstanding
    const conceptual = evaluateWorkingsSubmission({
      studentProfileId: "student-concept",
      questionId: q,
      subject: "mathematics",
      submissionModality: "paper_photo",
      extractedWorkingsText: "3/8 = 0.38 = 38%",
      imageConfidence: 0.92,
    });
    expect(conceptual.category).toBe("CONCEPTUAL_MISUNDERSTANDING");

    // 6. Unclear handwriting — asks to clarify, never fabricates highlights
    const unclear = evaluateWorkingsSubmission({
      studentProfileId: "student-blur",
      questionId: q,
      subject: "mathematics",
      submissionModality: "paper_photo",
      extractedWorkingsText: "3/8 = ???",
      imageConfidence: 0.45,
    });
    expect(unclear.category).toBe("UNCLEAR_HANDWRITING");
    expect(unclear.clarificationRequired).toBe(true);
    expect(unclear.verifiedHighlights).toEqual([]);
  });

  it("accepts multiple valid English interpretations when backed by text evidence", () => {
    const valid = evaluateWorkingsSubmission({
      studentProfileId: "student-eng-1",
      questionId: "english-lost-photograph",
      subject: "english",
      submissionModality: "paper_photo",
      extractedWorkingsText:
        "The phrase 'people laughing in the sun' makes the beach feel warm and full of joy.",
      imageConfidence: 0.93,
    });
    expect(valid.category).toBe("CORRECT_ANSWER_AND_METHOD");

    const needsQuote = evaluateWorkingsSubmission({
      studentProfileId: "student-eng-2",
      questionId: "english-lost-photograph",
      subject: "english",
      submissionModality: "typed",
      extractedWorkingsText: "It makes the beach feel really special and warm.",
    });
    expect(needsQuote.category).toBe("CORRECT_ANSWER_UNSUPPORTED_METHOD");
  });
});
