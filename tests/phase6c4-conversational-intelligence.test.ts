import { describe, it, expect } from "vitest";
import { classifyStudentIntent } from "@/modules/tutor/conversational-intent";
import {
  CONTROLLED_CONVERSATIONAL_MODEL_CONFIG,
  generateControlledTutorReply,
} from "@/modules/tutor/controlled-conversational-adapter";
import { getExerciseForSubject } from "@/modules/tutor/conversation-engine";
import { evaluateWorkingsSubmission } from "@/modules/tutor/progressive-hint-engine";

describe("Phase 6C.4 — Critical Conversational Intelligence & Educational Integrity Regressions", () => {
  it("1. Repeated confusion reproduces the exact founder failure and adapts meaningfully without repeating or praising", async () => {
    const prev = process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    delete process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    try {
      const history: Array<{ role: "TUTOR" | "STUDENT"; content: string }> = [
        {
          role: "TUTOR",
          content: "0.375 and 37.5% are right, but I can't see your working steps yet.",
        },
      ];

      const turns = [
        "i dont know what that means",
        "i still dont know what that means",
        "huh im still lost",
      ];
      const replies: string[] = [];

      for (const msg of turns) {
        const intent = classifyStudentIntent({
          message: msg,
          subject: "mathematics",
          recentHistory: history,
        });
        expect(intent.intent).toBe("EXPRESSION_OF_CONFUSION");
        expect(intent.isAttemptedAnswer).toBe(false);
        expect(intent.shouldRecordMasteryEvidence).toBe(false);

        const res = await generateControlledTutorReply({
          actorEmail: "maya.synthetic@studdzi.demo",
          conversationId: "reg-conv-1",
          subject: "mathematics",
          studentMessage: msg,
          studentIntent: intent.intent,
          consecutiveConfusionCount: intent.consecutiveConfusionCount,
          questionPrompt: "Write 3/8 as a decimal and as a percentage.",
          requiredTeacherMethod: "Divide numerator by denominator, then multiply by 100",
          orchestrationFeedback: "",
          selectedStrategyName: "Diagnostic Clarification",
          strategyAdapted: true,
          recentHistory: history,
        });

        expect(res.replyText).not.toMatch(/good start/i);
        expect(res.replyText).not.toContain("0.375");
        replies.push(res.replyText);
        history.push({ role: "STUDENT", content: msg });
        history.push({ role: "TUTOR", content: res.replyText });
      }

      // Every repeated confusion reply must meaningfully change approach (zero verbatim repetition)
      expect(replies[0]).not.toBe(replies[1]);
      expect(replies[1]).not.toBe(replies[2]);
      expect(replies[0]).not.toBe(replies[2]);
    } finally {
      if (prev !== undefined) process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED = prev;
    }
  });

  it("2–6. Classifies prerequisite requests, unexpected questions, alternative explanations, terminology, and incorrect answers accurately", () => {
    const prereq = classifyStudentIntent({
      message: "how do you even divide 3 by 8?",
      subject: "mathematics",
    });
    expect(prereq.intent).toBe("REQUEST_FOR_PREREQUISITE");
    expect(prereq.isAttemptedAnswer).toBe(false);
    expect(prereq.shouldRecordMasteryEvidence).toBe(false);

    const unexpected = classifyStudentIntent({
      message: "why do we multiply by 100 for percentages?",
      subject: "mathematics",
    });
    expect(unexpected.isAttemptedAnswer).toBe(false);

    const altExplain = classifyStudentIntent({
      message: "can you explain it another way with an example?",
      subject: "mathematics",
    });
    expect(altExplain.intent).toBe("REQUEST_FOR_ALTERNATIVE_EXPLANATION");
    expect(altExplain.isAttemptedAnswer).toBe(false);

    const term = classifyStudentIntent({
      message: "what is a denominator?",
      subject: "mathematics",
    });
    expect(term.intent).toBe("QUESTION_ABOUT_TERMINOLOGY");
    expect(term.termAskedAbout).toBe("denominator");
    expect(term.isAttemptedAnswer).toBe(false);

    const wrongAttempt = classifyStudentIntent({
      message: "3/8 = 0.38",
      subject: "mathematics",
    });
    expect(wrongAttempt.intent).toBe("ATTEMPTED_ANSWER");
    expect(wrongAttempt.isAttemptedAnswer).toBe(true);

    const review = evaluateWorkingsSubmission({
      studentProfileId: "reg-student",
      questionId: "maths-3-8-decimal-pct",
      subject: "mathematics",
      submissionModality: "typed",
      extractedWorkingsText: "3/8 = 0.38",
    });
    expect(review.category).toBe("CONCEPTUAL_MISUNDERSTANDING");
    expect(review.feedbackText).not.toMatch(/good start/i);
  });

  it("7. Handles equivalent English comprehension confusion, terminology, and evidence attempts", async () => {
    const prev = process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    delete process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    try {
      const engTerm = classifyStudentIntent({
        message: "what does dunes mean?",
        subject: "english",
      });
      expect(engTerm.intent).toBe("QUESTION_ABOUT_TERMINOLOGY");
      expect(engTerm.termAskedAbout).toBe("dunes");

      const engConfusion = classifyStudentIntent({
        message: "i dont understand what mood means here",
        subject: "english",
      });
      expect(engConfusion.intent).toBe("EXPRESSION_OF_CONFUSION");
      expect(engConfusion.shouldRecordMasteryEvidence).toBe(false);

      const engReply = await generateControlledTutorReply({
        actorEmail: "maya.synthetic@studdzi.demo",
        conversationId: "reg-eng-1",
        subject: "english",
        studentMessage: "what does dunes mean?",
        studentIntent: engTerm.intent,
        termAskedAbout: engTerm.termAskedAbout,
        questionPrompt: "How does the writer make the beach feel special?",
        requiredTeacherMethod: "Point -> Short Quoted Evidence -> Explain Effect",
        orchestrationFeedback: "",
        selectedStrategyName: "Diagnostic Clarification",
        strategyAdapted: true,
        recentHistory: [],
      });
      expect(engReply.replyText.toLowerCase()).toContain("dunes");
      expect(engReply.replyText).not.toMatch(/good start/i);
    } finally {
      if (prev !== undefined) process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED = prev;
    }
  });

  it("8. Prevents accidental answer leakage in interactive Maths diagrams before student attempts the active exercise", () => {
    const ex = getExerciseForSubject("mathematics", 0);
    expect(ex.questionId).toBe("maths-3-8-decimal-pct");
    expect(ex.defaultTool.mode).toBe("worked_analogue");
    // Must start on an analogous example (1/4), NEVER pre-set to the active exercise (3/8)!
    expect(ex.defaultTool.numerator).toBe(1);
    expect(ex.defaultTool.denominator).toBe(4);
    expect(ex.defaultTool.protectedExerciseFraction).toEqual({
      numerator: 3,
      denominator: 8,
    });
  });

  it("9–10. Prevents meaningless praise on non-answers and configures OpenAI Responses API with transparent fallback", () => {
    const nonAnswer = evaluateWorkingsSubmission({
      studentProfileId: "reg-student-2",
      questionId: "maths-3-8-decimal-pct",
      subject: "mathematics",
      submissionModality: "typed",
      extractedWorkingsText: "i dont know what that means",
    });
    expect(nonAnswer.feedbackText).not.toMatch(/good start/i);
    expect(nonAnswer.clarificationRequired).toBe(true);
    expect(CONTROLLED_CONVERSATIONAL_MODEL_CONFIG.endpoint).toBe(
      "https://api.openai.com/v1/responses"
    );
  });
});
