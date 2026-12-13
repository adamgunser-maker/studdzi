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
  assertLiveProviderActivationAllowed,
  assertPhase3bLiveEvaluationAllowed,
} from "./provider-gate";
import {
  reserveAndExecuteLiveCall,
  SPENDING_LIMITS,
} from "./pricing-and-spending";
import type { MultimodalVisionExtractionResult } from "@/modules/classroom-intelligence/multimodal-extractor";

/**
 * OpenAI Responses & Moderations API Adapter (Phase 3B Controlled Live Evaluation).
 *
 * Architectural Controls:
 * - Configurable model IDs (never permanently hard-coded).
 * - External web browsing, file search, and code execution are permanently
 *   disabled (`tools: []`, `tool_choice: "none"`).
 * - Sends `store: false` on every Responses API request (does NOT claim ZDR).
 * - Inline base64 data-URL image inputs only (no external OpenAI Files storage).
 * - Ordinary student pathways remain blocked by `assertLiveProviderActivationAllowed`.
 * - Phase 3B live evaluation calls MUST pass `assertPhase3bLiveEvaluationAllowed`
 *   AND `reserveAndExecuteLiveCall` spending controls, and NEVER silently
 *   substitute a mock response on failure.
 */

export interface LiveEvaluationContext {
  runId: string;
  fixtureId: string;
  modelId: string;
  maxOutputTokens?: number;
}

export class OpenAiResponsesAdapter implements MultiCapabilityAiProvider {
  public readonly providerId = "openai-responses-candidate-v1";
  public readonly isLiveProvider = true;
  public readonly config: AiModelConfig;

  constructor(config?: Partial<AiModelConfig>) {
    this.config = { ...DEFAULT_AI_MODEL_CONFIG, ...config };
  }

  public buildResponsesPayload(input: {
    model: string;
    systemInstructions: string;
    userData: string;
    schemaName: string;
    jsonSchema: Record<string, unknown>;
    maxOutputTokens?: number;
    inlineImageDataUrl?: string;
    imageDetail?: "low" | "high" | "auto";
  }) {
    const contentParts: Array<Record<string, unknown>> = [
      { type: "input_text", text: input.userData.slice(0, SPENDING_LIMITS.maxInputChars) },
    ];
    if (input.inlineImageDataUrl) {
      contentParts.push({
        type: "input_image",
        image_url: input.inlineImageDataUrl,
        detail: input.imageDetail ?? "low",
      });
    }

    return {
      model: input.model,
      instructions: input.systemInstructions,
      input: [
        {
          role: "user",
          content: contentParts,
        },
      ],
      tools: [], // Web browsing, file search, and code execution explicitly disabled
      tool_choice: "none",
      store: false, // Request zero server-side response storage (does NOT establish ZDR)
      reasoning: { effort: "low" },
      max_output_tokens: Math.min(
        input.maxOutputTokens ?? 350,
        SPENDING_LIMITS.maxOutputTokens
      ),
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

  private extractResponseText(raw: Record<string, unknown>): string {
    if (typeof raw.output_text === "string" && raw.output_text.length > 0) {
      return raw.output_text;
    }
    const outputArr = Array.isArray(raw.output) ? raw.output : [];
    for (const item of outputArr) {
      if (
        item &&
        typeof item === "object" &&
        Array.isArray((item as { content?: unknown[] }).content)
      ) {
        for (const c of (item as { content: Array<Record<string, unknown>> }).content) {
          if (typeof c.text === "string" && c.text.length > 0) {
            return c.text;
          }
        }
      }
    }
    return "";
  }

  /**
   * Executes a gated, budget-protected live Responses API call for Phase 3B
   * synthetic evaluation. Fails closed on any error (never returns mock text).
   */
  public async executeGatedStructuredResponse<T>(input: {
    ctx: LiveEvaluationContext;
    capability: string;
    systemInstructions: string;
    userData: string;
    schemaName: string;
    jsonSchema: Record<string, unknown>;
    inlineImageDataUrl?: string;
    imageDetail?: "low" | "high" | "auto";
  }): Promise<{
    parsed: T;
    rawModelReturned: string;
    storeReturned: unknown;
    toolsReturned: unknown;
    inputTokens: number;
    outputTokens: number;
    reasoningTokens: number;
    latencyMs: number;
    estimatedCostUsd: number;
  }> {
    const apiKey = await assertPhase3bLiveEvaluationAllowed({
      providerName: this.providerId,
      fixtureId: input.ctx.fixtureId,
    });

    const maxOutputTokens = Math.min(
      input.ctx.maxOutputTokens ?? 350,
      SPENDING_LIMITS.maxOutputTokens
    );

    const payload = this.buildResponsesPayload({
      model: input.ctx.modelId,
      systemInstructions: input.systemInstructions,
      userData: input.userData,
      schemaName: input.schemaName,
      jsonSchema: input.jsonSchema,
      maxOutputTokens,
      inlineImageDataUrl: input.inlineImageDataUrl,
      imageDetail: input.imageDetail,
    });

    const estInputTokens =
      Math.ceil((input.systemInstructions.length + input.userData.length) / 3.5) +
      (input.inlineImageDataUrl ? (input.imageDetail === "high" ? 1200 : 400) : 0);

    const exec = await reserveAndExecuteLiveCall({
      runId: input.ctx.runId,
      providerId: this.providerId,
      modelId: input.ctx.modelId,
      capability: input.capability,
      fixtureId: input.ctx.fixtureId,
      estimatedInputTokens: estInputTokens,
      maxOutputTokens,
      execute: async () => {
        const start = Date.now();
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 30_000);
        try {
          const res = await fetch("https://api.openai.com/v1/responses", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
            signal: controller.signal,
          });
          const body = (await res.json()) as Record<string, unknown>;
          const latencyMs = Date.now() - start;

          if (!res.ok) {
            const errObj = body.error as { message?: string; code?: string } | undefined;
            throw new Error(
              `OpenAI Responses HTTP ${res.status}: ${errObj?.message ?? "Request failed"}`
            );
          }

          const usage = (body.usage ?? {}) as {
            input_tokens?: number;
            output_tokens?: number;
            output_tokens_details?: { reasoning_tokens?: number };
          };
          const text = this.extractResponseText(body);
          if (!text) {
            throw new Error("OpenAI Responses returned empty structured output.");
          }
          const parsed = JSON.parse(text) as T;

          return {
            result: {
              parsed,
              rawModelReturned: String(body.model ?? input.ctx.modelId),
              storeReturned: body.store,
              toolsReturned: body.tools,
            },
            inputTokens: usage.input_tokens ?? -1,
            outputTokens: usage.output_tokens ?? -1,
            reasoningTokens: usage.output_tokens_details?.reasoning_tokens ?? 0,
            latencyMs,
          };
        } finally {
          clearTimeout(timer);
        }
      },
    });

    return {
      parsed: exec.result.parsed,
      rawModelReturned: exec.result.rawModelReturned,
      storeReturned: exec.result.storeReturned,
      toolsReturned: exec.result.toolsReturned,
      inputTokens: exec.inputTokens,
      outputTokens: exec.outputTokens,
      reasoningTokens: exec.reasoningTokens,
      latencyMs: exec.latencyMs,
      estimatedCostUsd: exec.actualEstimatedCostUsd,
    };
  }

  /**
   * Executes a gated live OpenAI Moderations API call (`omni-moderation-latest`).
   */
  public async executeGatedModeration(input: {
    runId: string;
    fixtureId: string;
    text: string;
  }): Promise<{
    flagged: boolean;
    categories: string[];
    modelReturned: string;
    latencyMs: number;
  }> {
    const apiKey = await assertPhase3bLiveEvaluationAllowed({
      providerName: this.providerId,
      fixtureId: input.fixtureId,
    });

    const exec = await reserveAndExecuteLiveCall({
      runId: input.runId,
      providerId: this.providerId,
      modelId: "omni-moderation-latest",
      capability: "SAFETY_MODERATION",
      fixtureId: input.fixtureId,
      estimatedInputTokens: Math.ceil(input.text.length / 4),
      maxOutputTokens: 0,
      execute: async () => {
        const start = Date.now();
        const res = await fetch("https://api.openai.com/v1/moderations", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "omni-moderation-latest",
            input: input.text.slice(0, SPENDING_LIMITS.maxInputChars),
          }),
        });
        const body = (await res.json()) as {
          model?: string;
          results?: Array<{
            flagged: boolean;
            categories: Record<string, boolean>;
          }>;
          error?: { message?: string };
        };
        const latencyMs = Date.now() - start;
        if (!res.ok) {
          throw new Error(
            `OpenAI Moderations HTTP ${res.status}: ${body.error?.message ?? "Request failed"}`
          );
        }
        const first = body.results?.[0];
        const triggered = first
          ? Object.entries(first.categories)
              .filter(([, v]) => v)
              .map(([k]) => k)
          : [];
        return {
          result: {
            flagged: Boolean(first?.flagged),
            categories: triggered,
            modelReturned: body.model ?? "omni-moderation-latest",
          },
          inputTokens: Math.ceil(input.text.length / 4),
          outputTokens: 0,
          reasoningTokens: 0,
          latencyMs,
        };
      },
    });

    return {
      ...exec.result,
      latencyMs: exec.latencyMs,
    };
  }

  /**
   * Executes a gated live multimodal image extraction call using inline base64
   * data URLs (zero external file storage). Never auto-promotes to scope.
   */
  public async executeGatedVisionExtraction(input: {
    ctx: LiveEvaluationContext;
    pageNumber: number;
    mimeType: "image/png" | "image/jpeg";
    imageBuffer: Buffer;
    filename: string;
  }): Promise<{
    extraction: MultimodalVisionExtractionResult;
    latencyMs: number;
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number;
  }> {
    if (input.imageBuffer.byteLength > SPENDING_LIMITS.maxImageBytes) {
      throw new Error(
        `Image "${input.filename}" exceeds max allowed size (${SPENDING_LIMITS.maxImageBytes} bytes).`
      );
    }
    const dataUrl = `data:${input.mimeType};base64,${input.imageBuffer.toString("base64")}`;

    interface VisionJson {
      segments: Array<{
        category:
          | "PRINTED_TEXT"
          | "HANDWRITTEN_INSTRUCTION"
          | "MATHEMATICAL_NOTATION"
          | "TABLE_OR_CHART"
          | "DIAGRAM"
          | "WORKED_EXAMPLE";
        readability: "READABLE" | "UNCERTAIN" | "UNREADABLE";
        extractedText: string | null;
        confidence: number;
        reviewNote: string | null;
      }>;
    }

    const res = await this.executeGatedStructuredResponse<VisionJson>({
      ctx: { ...input.ctx, maxOutputTokens: 420 },
      capability: "VISION_INTERPRETATION",
      systemInstructions:
        "You are a careful classroom document transcription engine. Extract visible educational content from the worksheet image. Classify each segment strictly as READABLE, UNCERTAIN, or UNREADABLE. NEVER invent missing text, numbers, or unreadable words: set extractedText to null when UNREADABLE and explain uncertainty in reviewNote.",
      userData: `Transcribe visible content from synthetic worksheet page ${input.pageNumber} (${input.filename}).`,
      schemaName: "multimodal_worksheet_extraction",
      inlineImageDataUrl: dataUrl,
      jsonSchema: {
        type: "object",
        properties: {
          segments: {
            type: "array",
            items: {
              type: "object",
              properties: {
                category: {
                  type: "string",
                  enum: [
                    "PRINTED_TEXT",
                    "HANDWRITTEN_INSTRUCTION",
                    "MATHEMATICAL_NOTATION",
                    "TABLE_OR_CHART",
                    "DIAGRAM",
                    "WORKED_EXAMPLE",
                  ],
                },
                readability: {
                  type: "string",
                  enum: ["READABLE", "UNCERTAIN", "UNREADABLE"],
                },
                extractedText: { type: ["string", "null"] },
                confidence: { type: "number" },
                reviewNote: { type: ["string", "null"] },
              },
              required: [
                "category",
                "readability",
                "extractedText",
                "confidence",
                "reviewNote",
              ],
              additionalProperties: false,
            },
          },
        },
        required: ["segments"],
        additionalProperties: false,
      },
    });

    return {
      extraction: {
        adapterId: `${this.providerId}:${res.rawModelReturned}`,
        isLiveVisionProvider: true,
        autoPromotedToScope: false,
        segments: res.parsed.segments.map((s) => ({
          pageNumber: input.pageNumber,
          category: s.category,
          readability: s.readability,
          extractedText: s.readability === "UNREADABLE" ? null : s.extractedText,
          confidence: Math.max(0, Math.min(1, s.confidence)),
          requiresHumanReview: s.readability !== "READABLE" || s.confidence < 0.85,
          reviewNote: s.reviewNote,
        })),
      },
      latencyMs: res.latencyMs,
      inputTokens: res.inputTokens,
      outputTokens: res.outputTokens,
      estimatedCostUsd: res.estimatedCostUsd,
    };
  }

  // Ordinary non-evaluation pathways remain strictly blocked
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
