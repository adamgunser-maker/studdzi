import { describe, it, expect } from "vitest";
import {
  buildHomeworkContextForModel,
  buildHomeworkSessionState,
  parseUploadedHomeworkItems,
  recordItemCompletionAndAdvance,
  selectNextQuestionOnStudentReadiness,
} from "@/modules/tutor/homework-session-manager";
import { classifyStudentIntent } from "@/modules/tutor/conversational-intent";
import { generateControlledTutorReply } from "@/modules/tutor/controlled-conversational-adapter";

const UNFAMILIAR_MATHS_HOMEWORK = `KOWHAI COLLEGE — YEAR 8 ALGEBRA & RATIOS HOMEWORK
Teacher Required Method: Show balancing steps on both sides of the equation.

1. Solve 3x + 4 = 19 by showing each balancing step on paper.
2. Share $45 between Tama and Aroha in the ratio 2:3. Show the value of 1 part first.
3. A garden bed is 4.5 m long and 2.2 m wide. Calculate its perimeter and area.
`;

const UNFAMILIAR_ENGLISH_HOMEWORK = `HARBOUR INTERMEDIATE — POETRY ANALYSIS SHEET
Marking Rubric: Quote one short phrase from the poem and explain its effect on the reader.

PASSAGE: "Fog crept quietly over the iron pier, swallowing the red ferry lights one by one."

Question 1: How does the poet make the fog feel alive? Use a short quote to support your idea.
Question 2: What mood does "swallowing the red ferry lights" create for the reader?
`;

describe("Phase 6C.6 — Teaching Efficiency, Independent Understanding & Autonomous Homework Management", () => {
  it("parses unfamiliar Maths & English homework documents dynamically (not hardcoded queues)", () => {
    const maths = parseUploadedHomeworkItems(UNFAMILIAR_MATHS_HOMEWORK, "mathematics");
    expect(maths.extractionStatus).toBe("COMPLETE");
    expect(maths.items).toHaveLength(3);
    expect(maths.items[0].prompt).toContain("3x + 4 = 19");
    expect(maths.items[1].prompt).toContain("ratio 2:3");
    expect(maths.items[2].prompt).toContain("4.5 m long");
    expect(maths.teacherInstructions.some((r) => /balancing steps/i.test(r))).toBe(true);

    const eng = parseUploadedHomeworkItems(UNFAMILIAR_ENGLISH_HOMEWORK, "english");
    expect(eng.extractionStatus).toBe("COMPLETE");
    expect(eng.items).toHaveLength(2);
    expect(eng.passageExcerpt).toContain("Fog crept quietly");
    expect(eng.items[0].prompt).toContain("fog feel alive");
    expect(eng.items[1].prompt).toContain("swallowing the red ferry lights");
  });

  it("distinguishes substantial assistance from independent mastery and stages a fresh check before advancing", () => {
    const state = buildHomeworkSessionState({
      subjectKey: "mathematics",
      homeworkTitle: "Fractions Revision",
      extractedText:
        "TOPIC 1: Fractions & Decimals\nLearning Objective: Convert 3/8 into a decimal and percentage.\nTOPIC 2: Adding Unlike Fractions\nLearning Objective: Add 3/4 + 1/8 using a common denominator.",
      starterQueue: [],
    });
    expect(state.items).toHaveLength(2);

    // 1. Completed with substantial assistance (e.g. 4 guided turns) -> MUST NOT mark independent!
    const assisted = recordItemCompletionAndAdvance(state, {
      subjectKey: "mathematics",
      hintsUsed: 1,
      assistedTurns: 4,
      wasFreshCheckAttempt: false,
    });
    expect(assisted.understandingLevel).toBe("ASSISTED_SUBSTANTIAL");
    expect(assisted.stagedFreshCheckPrompt).toContain("5/8");
    expect(assisted.updatedState.currentItemIndex).toBe(0);
    expect(assisted.updatedState.items[0].awaitingFreshCheck).toBe(true);

    // 2. Completing the fresh check independently -> FRESH_EXERCISE_VERIFIED & advances to Topic 2!
    const verified = recordItemCompletionAndAdvance(assisted.updatedState, {
      subjectKey: "mathematics",
      hintsUsed: 0,
      assistedTurns: 0,
      wasFreshCheckAttempt: true,
    });
    expect(verified.understandingLevel).toBe("FRESH_EXERCISE_VERIFIED");
    expect(verified.updatedState.currentItemIndex).toBe(1);
    expect(verified.nextItemPrompt).toContain("3/4 + 1/8");

    // 3. Completing Topic 2 independently (0 hints, 0 assisted turns) -> no unnecessary extra practice!
    const independent = recordItemCompletionAndAdvance(verified.updatedState, {
      subjectKey: "mathematics",
      hintsUsed: 0,
      assistedTurns: 0,
      wasFreshCheckAttempt: false,
    });
    expect(independent.understandingLevel).toBe("INDEPENDENT");
    expect(independent.stagedFreshCheckPrompt).toBeNull();
    expect(independent.allHomeworkComplete).toBe(true);
  });

  it("autonomously progresses through uploaded homework on 'yes'/'next'/'ready' and never asks student to send the next question", async () => {
    const prev = process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    delete process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    try {
      let state = buildHomeworkSessionState({
        subjectKey: "mathematics",
        homeworkTitle: "Year 8 Algebra & Ratios",
        extractedText: UNFAMILIAR_MATHS_HOMEWORK,
        starterQueue: [],
      });

      const step1 = selectNextQuestionOnStudentReadiness(state, "mathematics");
      expect(step1.action).toBe("NEXT_QUESTION");
      expect(step1.promptToIntroduce).toContain("ratio 2:3");
      state = step1.updatedState;

      const ctx = buildHomeworkContextForModel(state);
      expect(ctx).toContain("NEVER ask the student to send you the next question");
      expect(ctx).toContain("4.5 m long");

      const reply = await generateControlledTutorReply({
        actorEmail: "maya.synthetic@studdzi.demo",
        conversationId: "reg-6c6-1",
        subject: "mathematics",
        studentMessage: "yes",
        studentIntent: "REQUEST_TO_CONTINUE",
        questionPrompt: state.items[state.currentItemIndex].prompt,
        requiredTeacherMethod: state.items[state.currentItemIndex].requiredTeacherMethod,
        orchestrationFeedback: "",
        selectedStrategyName: "Autonomous Progression",
        strategyAdapted: false,
        nextExercisePrompt: step1.promptToIntroduce,
        homeworkContextSummary: ctx,
        sessionActionNote: `Introduce Question 2: ${step1.promptToIntroduce}`,
        recentHistory: [{ role: "TUTOR", content: "Ready for the next question?" }],
      });
      expect(reply.replyText).not.toMatch(/send me the next question/i);
      expect(reply.replyText).toContain("ratio 2:3");

      // Advance to Q3, then finish
      const step2 = selectNextQuestionOnStudentReadiness(state, "mathematics");
      expect(step2.action).toBe("NEXT_QUESTION");
      expect(step2.promptToIntroduce).toContain("4.5 m long");
      const step3 = selectNextQuestionOnStudentReadiness(step2.updatedState, "mathematics");
      expect(step3.action).toBe("HOMEWORK_COMPLETE");
      expect(step3.updatedState.sessionCompleted).toBe(true);
    } finally {
      if (prev !== undefined) process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED = prev;
    }
  });

  it("recognises natural session management phrases and flags incomplete extraction honestly", () => {
    expect(classifyStudentIntent({ message: "yes", subject: "mathematics" }).intent).toBe("REQUEST_TO_CONTINUE");
    expect(classifyStudentIntent({ message: "can we try another one?", subject: "mathematics" }).intent).toBe("REQUEST_TO_CONTINUE");
    expect(classifyStudentIntent({ message: "am I finished?", subject: "english" }).intent).toBe("REQUEST_SESSION_STATUS");
    expect(classifyStudentIntent({ message: "can we stop for today?", subject: "mathematics" }).intent).toBe("REQUEST_TO_STOP");

    const partial = buildHomeworkSessionState({
      subjectKey: "mathematics",
      homeworkTitle: "blurry-scan.jpg",
      extractedText: "",
      hasAttachment: true,
      starterQueue: [],
    });
    expect(partial.extractionStatus).toBe("PARTIAL");
    expect(partial.extractionNote).toContain("haven't been extracted");
  });
});
