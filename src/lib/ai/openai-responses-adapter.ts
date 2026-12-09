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
import { assertLiveProviderActivationAllowed } from "./provider-gate";

/**
 * Prepared OpenAI Responses API Candidate Adapter (INACTIVE IN PHASE 3A).
 *
 * Architectural Controls:
 * - Configurable model IDs via `AiModelConfig` (never hard-coded).
 * - External web browsing, arbitrary tool execution, and code interpreter are
 *   permanently disabled (`tools: []`).
 * - Server-side API credentials only (`process.env.OPENAI_API_KEY`).
 * - Every capability invokes `assertLiveProviderActivationAllowed()` BEFORE
 *   any HTTP request, guaranteeing zero billable network calls in Phase 3A.
 */
export class OpenAiResponsesAdapter implements MultiCapabilityAiProvider {
  public readonly providerId = "openai-responses-candidate-v1";
  public readonly isLiveProvider = true;
  public readonly config: AiModelConfig;

  constructor(config?: Partial<AiModelConfig>) {
    this.config = { ...DEFAULT_AI_MODEL_CONFIG, ...config };
  }

  /**
   * Builds the strict OpenAI Responses API request envelope with tools
   * disabled and structured JSON output enforced. Exported for unit testing
   * without making any network call.
   */
  public buildResponsesPayload(input: {
    model: string;
    systemInstructions: string;
    userData: string;
    schemaName: string;
    jsonSchema: Record<string, unknown>;
  }) {
    return {
      model: input.model,
      instructions: input.systemInstructions,
      input: [
        {
          role: "user",
          content: [{ type: "input_text", text: input.userData }],
        },
      ],
      tools: [], // Web browsing, file search, and code execution explicitly disabled
      tool_choice: "none",
      store: false, // Request zero server-side response storage where supported
      text: {
        format: {
          type: "json_schema",
          name: input.schemaName,
          strict: true,
          schema: input.jsonSchema,
        },
      },
    };
  }

  async generateTutoringTurn(
    _input: TutoringGenerationInput,
    _options?: AiCallOptions
  ): Promise<TutoringGenerationOutput> {
    assertLiveProviderActivationAllowed(this.providerId);
  }

  async classifyCurriculumRelevance(
    _input: {
      subjectName: string;
      approvedObjectiveTitles: string[];
      studentMessage: string;
    },
    _options?: AiCallOptions
  ): Promise<CurriculumRelevanceResult> {
    assertLiveProviderActivationAllowed(this.providerId);
  }

  async moderateContent(
    _input: { text: string; direction: "INPUT" | "OUTPUT" },
    _options?: AiCallOptions
  ): Promise<ModerationResult> {
    assertLiveProviderActivationAllowed(this.providerId);
  }

  async evaluateTutorResponse(
    _input: {
      responseText: string;
      requiredTeacherMethod: string;
      prohibitedMethods: string[];
      educationalStage: "PRIMARY" | "SECONDARY" | "UNIVERSITY";
    },
    _options?: AiCallOptions
  ): Promise<ResponseComplianceResult> {
    assertLiveProviderActivationAllowed(this.providerId);
  }
}

export const openAiResponsesCandidateAdapter = new OpenAiResponsesAdapter();
