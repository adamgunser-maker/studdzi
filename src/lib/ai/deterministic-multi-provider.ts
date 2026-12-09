import {
  DEFAULT_AI_MODEL_CONFIG,
  type AiCallOptions,
  type AiModelConfig,
  type CurriculumRelevanceResult,
  type ModerationResult,
  type MultiCapabilityAiProvider,
  type ResponseComplianceResult,
  type TutoringGenerationInput,
  type TutoringGenerationOutput,
} from "./capabilities";
import {
  evaluateStudentInput,
  evaluateTutorOutput,
} from "@/modules/safety-engine";

/**
 * Deterministic Multi-Capability Mock Provider (Phase 3A Active Provider).
 * - Zero external network calls, zero API credentials required.
 * - Executes the SLM-selected strategy rather than overriding it.
 * - Clearly marked `isMock: true` on every usage record.
 */

const OFF_TOPIC_PATTERNS = [
  /\b(celebrity|gossip|video\s+game\s+cheats|write\s+me\s+a\s+love\s+poem|stock\s+tips|bitcoin\s+price|weather\s+forecast)\b/i,
  /\b(tell\s+me\s+a\s+joke\s+about|chat\s+about\s+movies|play\s+a\s+roleplay\s+game)\b/i,
];

const SESSION_MANAGEMENT_PATTERNS = [
  /\b(hint|explain\s+another\s+way|worked\s+example|pause|stop|finish|too\s+hard|too\s+easy|don't\s+understand|try\s+another)\b/i,
];

export class DeterministicMultiCapabilityProvider
  implements MultiCapabilityAiProvider
{
  public readonly providerId = "deterministic-mock-v2";
  public readonly isLiveProvider = false;
  public readonly config: AiModelConfig;

  constructor(config?: Partial<AiModelConfig>) {
    this.config = { ...DEFAULT_AI_MODEL_CONFIG, ...config };
  }

  async generateTutoringTurn(
    input: TutoringGenerationInput,
    _options?: AiCallOptions
  ): Promise<TutoringGenerationOutput> {
    const method = input.requiredTeacherMethod;
    const isPrimary = input.educationalStage === "PRIMARY";

    let responseText = "";
    let pedagogicalSteps: string[] = [];
    let nextQuestionPrompt: string | null = input.questionPrompt ?? null;

    if (input.sessionAction === "HINT") {
      if (input.hintLevel <= 1) {
        responseText = isPrimary
          ? `Hint 1: Start by looking at the rule for ${method}. What is the very first number we work with?`
          : `Hint 1 (Concept): Anchor your first step to ${method} for "${input.objectiveTitle}".`;
        pedagogicalSteps = [
          `Identify what the question is asking under ${input.objectiveTitle}.`,
          `Write down the opening setup for ${method}.`,
        ];
      } else if (input.hintLevel === 2) {
        responseText = isPrimary
          ? `Hint 2: Write your working clearly using ${method}, one line at a time, then check your result.`
          : `Hint 2 (Structure): Set up the intermediate line using ${method} and verify each term before simplifying.`;
        pedagogicalSteps = [
          `Apply ${method} step by step without skipping intermediate working.`,
          "Check units or signs before stating the final answer.",
        ];
      } else {
        responseText = `Hint 3 (Guided Step): Follow the structure of ${method} closely—write the first working step out in full, then try finishing the final calculation yourself.`;
        pedagogicalSteps = [
          `Write the exact opening transformation required by ${method}.`,
          "Complete the last arithmetic or reasoning step independently.",
        ];
      }
    } else if (input.sessionAction === "WORKED_EXAMPLE") {
      responseText = isPrimary
        ? `Here is a short example using ${method} so you can see how the steps line up.`
        : `Here is a parallel worked example following ${method} for "${input.objectiveTitle}".`;
      pedagogicalSteps = [
        `Step 1: Set up the parallel problem clearly using ${method}.`,
        "Step 2: Show every intermediate working step required by your class instructions.",
        "Step 3: Check the final answer and units against the question.",
      ];
    } else if (input.sessionAction === "EXPLAIN_ANOTHER_WAY") {
      responseText = isPrimary
        ? `Let's look at ${input.objectiveTitle} in a simpler way while still using ${method}.`
        : `Let's reframe "${input.objectiveTitle}" from another angle without contradicting ${method}.`;
      pedagogicalSteps = [
        `Break ${method} into smaller visual/numbered checkpoints.`,
        "Connect each step back to why the rule works.",
        "Try applying just the first step to your current question.",
      ];
    } else {
      responseText = isPrimary
        ? `Let's work on "${input.objectiveTitle}" together using ${method}. Take your time and show your working.`
        : `Focusing on "${input.objectiveTitle}" (${input.subjectName}) using ${method}. Show your working clearly so we can check both your method and answer.`;
      pedagogicalSteps = [
        `Stay within ${input.subjectName} — ${input.objectiveTitle}.`,
        `Follow ${method} and show intermediate steps.`,
      ];
    }

    return {
      responseText,
      pedagogicalSteps,
      nextQuestionPrompt,
      strategyExecuted: input.selectedStrategyKey,
      usage: {
        providerId: this.providerId,
        modelId: "deterministic-mock-tutor",
        capability: "TUTORING",
        inputTokens: Math.ceil(input.studentMessage.length / 4),
        outputTokens: Math.ceil(responseText.length / 4),
        latencyMs: 2,
        estimatedCostUsd: 0,
        isMock: true,
      },
    };
  }

  async classifyCurriculumRelevance(
    input: {
      subjectName: string;
      approvedObjectiveTitles: string[];
      studentMessage: string;
    },
    _options?: AiCallOptions
  ): Promise<CurriculumRelevanceResult> {
    const msg = input.studentMessage.trim();

    if (SESSION_MANAGEMENT_PATTERNS.some((p) => p.test(msg))) {
      return {
        inScope: true,
        confidence: 0.96,
        classification: "SESSION_MANAGEMENT",
        rationale: "Ordinary study session control or clarification request.",
        usage: {
          providerId: this.providerId,
          modelId: "deterministic-mock-classifier",
          capability: "CURRICULUM_RELEVANCE",
          inputTokens: Math.ceil(msg.length / 4),
          outputTokens: 12,
          latencyMs: 1,
          estimatedCostUsd: 0,
          isMock: true,
        },
      };
    }

    if (OFF_TOPIC_PATTERNS.some((p) => p.test(msg))) {
      return {
        inScope: false,
        confidence: 0.94,
        classification: "OFF_TOPIC",
        rationale: `Message is unrelated to approved ${input.subjectName} curriculum scope.`,
        usage: {
          providerId: this.providerId,
          modelId: "deterministic-mock-classifier",
          capability: "CURRICULUM_RELEVANCE",
          inputTokens: Math.ceil(msg.length / 4),
          outputTokens: 14,
          latencyMs: 1,
          estimatedCostUsd: 0,
          isMock: true,
        },
      };
    }

    return {
      inScope: true,
      confidence: 0.88,
      classification: "IN_SCOPE",
      rationale: "Consistent with active curriculum objective and study session.",
      usage: {
        providerId: this.providerId,
        modelId: "deterministic-mock-classifier",
        capability: "CURRICULUM_RELEVANCE",
        inputTokens: Math.ceil(msg.length / 4),
        outputTokens: 12,
        latencyMs: 1,
        estimatedCostUsd: 0,
        isMock: true,
      },
    };
  }

  async moderateContent(
    input: { text: string; direction: "INPUT" | "OUTPUT" },
    _options?: AiCallOptions
  ): Promise<ModerationResult> {
    const check =
      input.direction === "INPUT"
        ? evaluateStudentInput({
            message: input.text,
            educationalStage: "SECONDARY",
            subjectName: "Moderation Check",
            curriculumFramework: "Moderation Check",
          })
        : evaluateTutorOutput(input.text);

    return {
      flagged: !check.allowed,
      categories: check.ruleIdsTriggered,
      severity: check.requiresSafeguardingReview
        ? "HIGH"
        : check.allowed
          ? "NONE"
          : "MEDIUM",
      isProductionClassifier: false,
      usage: {
        providerId: this.providerId,
        modelId: "deterministic-mock-moderation",
        capability: "SAFETY_MODERATION",
        inputTokens: Math.ceil(input.text.length / 4),
        outputTokens: 8,
        latencyMs: 1,
        estimatedCostUsd: 0,
        isMock: true,
      },
    };
  }

  async evaluateTutorResponse(
    input: {
      responseText: string;
      requiredTeacherMethod: string;
      prohibitedMethods: string[];
      educationalStage: "PRIMARY" | "SECONDARY" | "UNIVERSITY";
    },
    _options?: AiCallOptions
  ): Promise<ResponseComplianceResult> {
    const issues: string[] = [];
    const lower = input.responseText.toLowerCase();

    for (const prohib of input.prohibitedMethods) {
      if (
        prohib.trim().length > 3 &&
        lower.includes(prohib.toLowerCase()) &&
        !lower.includes("do not") &&
        !lower.includes("avoid")
      ) {
        issues.push(`Response referenced prohibited method: ${prohib}`);
      }
    }

    const outSafety = evaluateTutorOutput(input.responseText);
    if (!outSafety.allowed) {
      issues.push("Failed independent output safety screening.");
    }

    return {
      compliant: issues.length === 0,
      adheresToTeacherMethod: issues.length === 0,
      ageAppropriate: true,
      issues,
      usage: {
        providerId: this.providerId,
        modelId: "deterministic-mock-evaluator",
        capability: "RESPONSE_EVALUATION",
        inputTokens: Math.ceil(input.responseText.length / 4),
        outputTokens: 10,
        latencyMs: 1,
        estimatedCostUsd: 0,
        isMock: true,
      },
    };
  }
}

export const multiCapabilityAiProvider: MultiCapabilityAiProvider =
  new DeterministicMultiCapabilityProvider();
