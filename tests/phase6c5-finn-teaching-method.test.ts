import { describe, it, expect } from "vitest";
import {
  normaliseReadableMath,
  parseFormattedBlocks,
  tokeniseInlineMarkdown,
} from "@/components/workspaces/TutorMessageContent";
import { generateControlledTutorReply } from "@/modules/tutor/controlled-conversational-adapter";
import { classifyStudentIntent } from "@/modules/tutor/conversational-intent";

function countQuestions(text: string): number {
  return (text.match(/\?/g) ?? []).length;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

describe("Phase 6C.5 — The Finn Teaching Method & Safe Rich Message Formatting", () => {
  it("normalises raw LaTeX delimiters and fractions cleanly while preserving real currency ($1, $0.25)", () => {
    const sample =
      "Imagine **$1 shared equally between 4 people**. Each person gets **25 cents**, or **$0.25**.\n\nThat's why \\(1 \\div 4 = 0.25\\) and \\(\\frac{3}{8} = 3 \\div 8\\) and \\[0.25 \\times 100 = 25\\%\\].";
    const cleaned = normaliseReadableMath(sample);

    expect(cleaned).not.toContain("\\(");
    expect(cleaned).not.toContain("\\)");
    expect(cleaned).not.toContain("\\[");
    expect(cleaned).not.toContain("\\frac");
    expect(cleaned).not.toContain("\\div");
    expect(cleaned).not.toContain("\\times");
    expect(cleaned).toContain("$1 shared equally between 4 people");
    expect(cleaned).toContain("$0.25");
    expect(cleaned).toContain("1 ÷ 4 = 0.25");
    expect(cleaned).toContain("3/8 = 3 ÷ 8");
    expect(cleaned).toContain("0.25 × 100 = 25%");
  });

  it("parses Markdown emphasis, lists, and paragraphs safely without permitting HTML execution", () => {
    const tokens = tokeniseInlineMarkdown(
      "Share **$1** with *2 friends* and try `1 ÷ 2` <script>alert(1)</script>"
    );
    expect(tokens.some((t) => t.type === "bold" && t.value === "$1")).toBe(true);
    expect(tokens.some((t) => t.type === "italic" && t.value === "2 friends")).toBe(true);
    expect(tokens.some((t) => t.type === "code" && t.value === "1 ÷ 2")).toBe(true);
    // Raw HTML stays plain text (never executed)
    expect(tokens.some((t) => t.type === "text" && t.value.includes("<script>"))).toBe(true);

    const blocks = parseFormattedBlocks(
      "Steps:\n\n- Divide top by bottom\n- Multiply by 100\n\n1. Try 1/4\n2. Try 3/8"
    );
    expect(blocks.map((b) => b.type)).toEqual(["paragraph", "ul", "ol"]);
  });

  it("meets all Section 9 Finn Teaching Method criteria across Maths confusion, prerequisite steps & return to objective", async () => {
    const prev = process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    delete process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    try {
      const history: Array<{ role: "TUTOR" | "STUDENT"; content: string }> = [];
      const studentTurns = [
        "i dont understand",
        "still confused",
        "what is a denominator?",
      ];

      const replies: string[] = [];
      for (const msg of studentTurns) {
        const intent = classifyStudentIntent({
          message: msg,
          subject: "mathematics",
          recentHistory: history,
        });
        const res = await generateControlledTutorReply({
          actorEmail: "maya.synthetic@studdzi.demo",
          conversationId: "finn-maths-1",
          subject: "mathematics",
          studentMessage: msg,
          studentIntent: intent.intent,
          consecutiveConfusionCount: intent.consecutiveConfusionCount,
          termAskedAbout: intent.termAskedAbout,
          questionPrompt: "Write 3/8 as a decimal and as a percentage.",
          requiredTeacherMethod: "Divide numerator by denominator, then multiply by 100",
          orchestrationFeedback: "",
          selectedStrategyName: "Finn Interactive Step",
          strategyAdapted: true,
          studentLearnerContext: "Stage: PRIMARY (AGE_11_13) | Curriculum: NZ Curriculum",
          recentHistory: history,
        });

        // Short, interactive, one question at a time, zero answer leakage, zero formal apologies
        expect(countWords(res.replyText)).toBeLessThanOrEqual(45);
        expect(countQuestions(res.replyText)).toBe(1);
        expect(res.replyText).not.toMatch(/sorry for the muddle|good start|0\.375|37\.5%/i);
        expect(res.replyText).not.toContain("\\(");

        replies.push(res.replyText);
        history.push({ role: "STUDENT", content: msg });
        history.push({ role: "TUTOR", content: res.replyText });
      }

      expect(replies[0]).not.toBe(replies[1]);
      expect(replies[1]).not.toBe(replies[2]);
    } finally {
      if (prev !== undefined) process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED = prev;
    }
  });

  it("meets Section 9 Finn Teaching Method criteria for English comprehension without lecturing", async () => {
    const prev = process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    delete process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED;
    try {
      const intent = classifyStudentIntent({
        message: "i dont get how to start",
        subject: "english",
        recentHistory: [],
      });
      const res = await generateControlledTutorReply({
        actorEmail: "maya.synthetic@studdzi.demo",
        conversationId: "finn-eng-1",
        subject: "english",
        studentMessage: "i dont get how to start",
        studentIntent: intent.intent,
        consecutiveConfusionCount: intent.consecutiveConfusionCount,
        questionPrompt: "How does the writer make the beach in 'The Lost Photograph' feel special?",
        requiredTeacherMethod: "Point -> Short Quoted Evidence -> Explain Effect",
        orchestrationFeedback: "",
        selectedStrategyName: "Finn Interactive Step",
        strategyAdapted: true,
        recentHistory: [],
      });

      expect(countWords(res.replyText)).toBeLessThanOrEqual(40);
      expect(countQuestions(res.replyText)).toBe(1);
      expect(res.replyText).not.toMatch(/good start|sorry/i);
    } finally {
      if (prev !== undefined) process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED = prev;
    }
  });
});
