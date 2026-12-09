import type {
  AiProvider,
  CurriculumScopedTutorRequest,
  CurriculumScopedTutorResponse,
} from "./types";

/**
 * Phase 1 Deterministic Mock AI Provider.
 * - Makes ZERO external network calls.
 * - Never sends student data to third-party LLM vendors.
 * - Produces predictable, curriculum-bounded responses shaped by the SLM's
 *   selected teaching strategy.
 */
export class DeterministicMockAiProvider implements AiProvider {
  public readonly providerId = "deterministic-mock-v1";
  public readonly isLiveProvider = false;

  async generateCurriculumResponse(
    request: CurriculumScopedTutorRequest
  ): Promise<CurriculumScopedTutorResponse> {
    const primaryMethod =
      request.approvedMethods[0] ?? "the curriculum-approved step-by-step method";

    const stageTone =
      request.educationalStage === "PRIMARY"
        ? "Let's work through one clear step at a time."
        : request.educationalStage === "SECONDARY"
          ? "Let's break this down using your curriculum's approved method."
          : "Let's structure the reasoning rigorously and verify each step.";

    const stepsByStrategy: Record<string, string[]> = {
      "worked-example-scaffolding": [
        `Identify the target objective: ${request.objectiveTitle}.`,
        `Apply the approved method (${primaryMethod}) to a parallel example first.`,
        "Mirror the same structure on your problem and verify each intermediate line.",
      ],
      "socratic-guided-inquiry": [
        `Anchor to ${request.subjectName} (${request.curriculumFramework}).`,
        `Identify which assumption or rule from "${primaryMethod}" applies first.`,
        "Test your next step and explain why it preserves equivalence or validity.",
      ],
      "spaced-retrieval-check": [
        `Recall the core rule for ${request.objectiveTitle} before checking notes.`,
        `Check your recalled steps against ${primaryMethod}.`,
        "Apply the rule to one short verification item.",
      ],
      "stepwise-hint-ladder": [
        `Hint 1 (Concept): Focus on ${request.objectiveTitle}.`,
        `Hint 2 (Method): Start with ${primaryMethod}.`,
        "Hint 3 (Check): Verify your result against the question constraints.",
      ],
      "contrasting-cases": [
        `Compare a valid application of ${primaryMethod} against a common error.`,
        "Spot the exact line where the invalid method breaks the rule.",
        "Rewrite the step cleanly using the approved approach.",
      ],
    };

    const pedagogicalSteps =
      stepsByStrategy[request.selectedStrategyKey] ??
      stepsByStrategy["worked-example-scaffolding"];

    const responseText = [
      `[Phase 1 Deterministic Tutor — ${request.selectedStrategyName}]`,
      stageTone,
      `Staying within ${request.subjectName} (${request.curriculumFramework}) — "${request.objectiveTitle}":`,
      `Your teacher/curriculum specifies using ${primaryMethod}. Rather than jumping to a final answer, let's walk through the first structured step together.`,
    ].join(" ");

    const checkpointQuestion =
      request.educationalStage === "PRIMARY"
        ? `What is the very first number or piece of information we should write down using ${primaryMethod}?`
        : `Using ${primaryMethod}, what would you write as your first justified step for "${request.objectiveTitle}"?`;

    return {
      providerId: this.providerId,
      isMock: true,
      responseText,
      pedagogicalSteps,
      checkpointQuestion,
      strategyApplied: request.selectedStrategyKey,
      curriculumAlignmentNote: `Scoped to ${request.curriculumFramework} · ${request.subjectName}`,
    };
  }
}

export const aiProvider: AiProvider = new DeterministicMockAiProvider();
