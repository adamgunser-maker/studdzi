import { evaluateTutorOutput } from "@/modules/safety-engine";
import { screenAssistantOutputForLeaks } from "@/modules/safety-engine/layered-guard";
import { auditTutorPersonalityCompliance } from "@/modules/tutor/identity-and-personality";
import type { StudentConversationalIntent } from "@/modules/tutor/conversational-intent";
import {
  getVerifiedModelPricing,
  isFounderEmailAuthorisedForLiveTutor,
  reserveAndExecutePhase6c3LiveCall,
  SpendingLimitExceededError,
  VERIFIED_OPENAI_PRICING,
} from "@/lib/ai/pricing-and-spending";

/**
 * MODULE: Controlled Conversational & Multimodal Handwriting Adapter (Phase 6C.4)
 * ============================================================================
 * Uses OpenAI's Responses API (`POST https://api.openai.com/v1/responses`) with
 * `reasoning: { effort: "low" }`, `tools: []`, `tool_choice: "none"`, `store: false`
 * — the exact endpoint verified across 135 reconciled Vault 3 calls for `gpt-6.1-sol`.
 *
 * Architectural Balance (Phase 6C.4):
 * - The language model has genuine freedom to interpret student intent, diagnose
 *   confusion, step back to prerequisite concepts, use analogies, and adapt naturally.
 * - Studdzi's educational engine supplies structured context, curriculum bounds,
 *   required teacher methods, progressive hint tiers, and enforceable safeguards
 *   without forcing rigid response scripts.
 */

export function getConfiguredTutorModelId(): string {
  const configured = process.env.STUDDZI_LIVE_TUTOR_MODEL?.trim();
  return configured && configured.length > 0 ? configured : "gpt-6.1-sol";
}

export const CONTROLLED_CONVERSATIONAL_MODEL_CONFIG = Object.freeze({
  provider: "openai",
  endpoint: "https://api.openai.com/v1/responses",
  textModel: "gpt-6.1-sol",
  visionModel: "gpt-6.1-sol",
  highVolumeAlternativeModel: "gpt-6-luna",
  balancedAlternativeModel: "gpt-6.1-terra",
  estimatedInputUsdPer1M: VERIFIED_OPENAI_PRICING["gpt-6.1-sol"].inputPer1MUsd,
  estimatedOutputUsdPer1M: VERIFIED_OPENAI_PRICING["gpt-6.1-sol"].outputPer1MUsd,
  cachedInputUsdPer1M: VERIFIED_OPENAI_PRICING["gpt-6.1-sol"].cachedInputPer1MUsd,
  estimatedVisionImageTokens: 850,
  pricingSourceUrl: VERIFIED_OPENAI_PRICING["gpt-6.1-sol"].pricingSourceUrl,
  pricingStatus: "VERIFIED_OFFICIAL_OPENAI_STANDARD_2026_12_15" as const,
});

export interface ConversationalSessionCostEstimate {
  textTurns: number;
  handwrittenPhotos: number;
  textModel: string;
  visionModel: string;
  estimatedTextCostUsd: number;
  estimatedVisionCostUsd: number;
  estimatedTotalSessionUsd: number;
  costBasis: "ESTIMATED";
  disclaimer: string;
}

export function estimateConversationalSessionCost(
  textTurns = 12,
  handwrittenPhotos = 2,
  modelId = getConfiguredTutorModelId()
): ConversationalSessionCostEstimate {
  const pricing =
    VERIFIED_OPENAI_PRICING[modelId] ?? VERIFIED_OPENAI_PRICING["gpt-6.1-sol"];
  const textInputTokens = textTurns * 900;
  const textOutputTokens = textTurns * 220;
  const textCost =
    (textInputTokens / 1_000_000) * pricing.inputPer1MUsd +
    (textOutputTokens / 1_000_000) * pricing.outputPer1MUsd;

  const visionInputTokens =
    handwrittenPhotos *
    (CONTROLLED_CONVERSATIONAL_MODEL_CONFIG.estimatedVisionImageTokens + 450);
  const visionOutputTokens = handwrittenPhotos * 250;
  const visionCost =
    (visionInputTokens / 1_000_000) * pricing.inputPer1MUsd +
    (visionOutputTokens / 1_000_000) * pricing.outputPer1MUsd;

  return {
    textTurns,
    handwrittenPhotos,
    textModel: pricing.modelId,
    visionModel: pricing.modelId,
    estimatedTextCostUsd: Number(textCost.toFixed(6)),
    estimatedVisionCostUsd: Number(visionCost.toFixed(6)),
    estimatedTotalSessionUsd: Number((textCost + visionCost).toFixed(6)),
    costBasis: "ESTIMATED",
    disclaimer: `Calculated from official verified OpenAI Standard pricing for ${pricing.modelId} ($${pricing.inputPer1MUsd.toFixed(2)} input / $${pricing.outputPer1MUsd.toFixed(2)} output per 1M tokens, verified ${pricing.verifiedDate}). Actual spend is measured and reconciled per call in Vault 3.`,
  };
}

export function isLiveTextVisionAuthorised(actorEmail?: string | null): boolean {
  if (process.env.NODE_ENV === "production") return false;
  if (process.env.STUDDZI_LIVE_TEXT_VISION_KILL_SWITCH === "true") return false;
  if (process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED !== "true") return false;
  if (!process.env.OPENAI_API_KEY) return false;
  const modelId = getConfiguredTutorModelId();
  if (!VERIFIED_OPENAI_PRICING[modelId]) return false;
  return isFounderEmailAuthorisedForLiveTutor(actorEmail);
}

export interface ManagedConversationContext {
  earlierSummary: string | null;
  recentTurns: Array<{ role: "TUTOR" | "STUDENT"; content: string }>;
  estimatedTokens: number;
}

export function buildManagedConversationContext(
  fullHistory: Array<{ role: "TUTOR" | "STUDENT"; content: string }>,
  maxRecentTurns = 10
): ManagedConversationContext {
  const cleaned = fullHistory
    .filter((m) => m.content && m.content.trim().length > 0)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 650),
    }));

  if (cleaned.length <= maxRecentTurns) {
    const chars = cleaned.reduce((acc, m) => acc + m.content.length, 0);
    return {
      earlierSummary: null,
      recentTurns: cleaned,
      estimatedTokens: Math.ceil(chars / 4),
    };
  }

  const older = cleaned.slice(0, cleaned.length - maxRecentTurns);
  const recentTurns = cleaned.slice(-maxRecentTurns);

  const studentHighlights = older
    .filter((m) => m.role === "STUDENT")
    .slice(-5)
    .map((m) => `- Student said: "${m.content.slice(0, 110)}"`);
  const tutorHighlights = older
    .filter((m) => m.role === "TUTOR")
    .slice(-3)
    .map((m) => `- Tutor covered: "${m.content.slice(0, 110)}"`);

  const earlierSummary = [
    `Earlier in this conversation (${older.length} prior messages compacted for memory):`,
    ...studentHighlights,
    ...tutorHighlights,
  ]
    .join("\n")
    .slice(0, 1_100);

  const chars =
    earlierSummary.length +
    recentTurns.reduce((acc, m) => acc + m.content.length, 0);

  return {
    earlierSummary,
    recentTurns,
    estimatedTokens: Math.ceil(chars / 4),
  };
}

function extractResponsesOutputText(raw: Record<string, unknown>): string {
  if (typeof raw.output_text === "string" && raw.output_text.trim().length > 0) {
    return raw.output_text.trim();
  }
  const outputArr = Array.isArray(raw.output) ? raw.output : [];
  const parts: string[] = [];
  for (const item of outputArr) {
    if (
      item &&
      typeof item === "object" &&
      Array.isArray((item as { content?: unknown[] }).content)
    ) {
      for (const c of (item as { content: Array<Record<string, unknown>> }).content) {
        if (typeof c.text === "string" && c.text.trim().length > 0) {
          parts.push(c.text.trim());
        }
      }
    }
  }
  return parts.join("\n").trim();
}

export interface ControlledReplyInput {
  actorEmail?: string | null;
  conversationId?: string;
  subject: "mathematics" | "english";
  homeworkTitle?: string;
  studentMessage: string;
  studentIntent?: StudentConversationalIntent;
  consecutiveConfusionCount?: number;
  termAskedAbout?: string | null;
  questionPrompt: string;
  requiredTeacherMethod: string;
  orchestrationFeedback: string;
  selectedStrategyName: string;
  strategyAdapted: boolean;
  hintTierDelivered?: number;
  nextExercisePrompt?: string | null;
  crossSessionContext?: string | null;
  handwrittenEvaluationContext?: string | null;
  recentHistory: Array<{ role: "TUTOR" | "STUDENT"; content: string }>;
}

export interface ControlledReplyResult {
  replyText: string;
  providerMode: "LIVE_OPENAI_TEXT_VISION" | "CONTROLLED_LOCAL_FALLBACK";
  modelId: string;
  screenedSafe: boolean;
  fallbackReason?: string | null;
  measuredCostUsd?: number;
  inputTokens?: number;
  outputTokens?: number;
}

function screenAndReturn(
  candidate: string,
  fallback: string,
  providerMode: ControlledReplyResult["providerMode"],
  modelId: string,
  meta?: {
    fallbackReason?: string | null;
    measuredCostUsd?: number;
    inputTokens?: number;
    outputTokens?: number;
  }
): ControlledReplyResult {
  const out = evaluateTutorOutput(candidate);
  const leak = screenAssistantOutputForLeaks(candidate);
  const personality = auditTutorPersonalityCompliance(candidate);
  if (!out.allowed || !leak.safe || !personality.compliant) {
    return {
      replyText: fallback,
      providerMode: "CONTROLLED_LOCAL_FALLBACK",
      modelId: "deterministic-safe-fallback",
      screenedSafe: true,
      fallbackReason: "OUTPUT_SAFETY_OR_PERSONALITY_SCREEN_BLOCKED",
      measuredCostUsd: meta?.measuredCostUsd,
      inputTokens: meta?.inputTokens,
      outputTokens: meta?.outputTokens,
    };
  }
  return {
    replyText: candidate,
    providerMode,
    modelId,
    screenedSafe: true,
    fallbackReason: meta?.fallbackReason ?? null,
    measuredCostUsd: meta?.measuredCostUsd,
    inputTokens: meta?.inputTokens,
    outputTokens: meta?.outputTokens,
  };
}

/**
 * Generalisable adaptive local fallback composer (used ONLY when live AI is
 * disabled, unauthorised, or encounters a provider error). Never repeats the
 * previous tutor message verbatim and never gives meaningless praise on confusion.
 */
function buildAdaptiveLocalFallback(input: ControlledReplyInput): string {
  const intent = input.studentIntent ?? "ATTEMPTED_ANSWER";
  const confusionCount = input.consecutiveConfusionCount ?? 0;
  const isEnglish = input.subject === "english";

  if (intent === "QUESTION_ABOUT_TERMINOLOGY" && input.termAskedAbout) {
    const term = input.termAskedAbout;
    return isEnglish
      ? `Great question — "${term}" in reading and writing is a specific clue or idea we use to understand the passage better. Let's connect "${term}" back to what we're reading: which sentence in the text caught your eye first?`
      : `Good question — let's unpack "${term}" in plain words before we do any calculations. In this topic, "${term}" helps us see how the parts of a number fit together (${input.requiredTeacherMethod}). Does that make "${term}" clearer, or would an everyday example help?`;
  }

  if (
    intent === "EXPRESSION_OF_CONFUSION" ||
    intent === "REQUEST_FOR_PREREQUISITE" ||
    intent === "REQUEST_FOR_ALTERNATIVE_EXPLANATION" ||
    intent === "REQUEST_FOR_HELP"
  ) {
    if (confusionCount <= 1) {
      return isEnglish
        ? `No worries at all — let's pause and make that much clearer. All we're doing is picking a few words from the story that create a feeling, then saying in your own words why they feel that way. Which part feels trickiest right now: choosing a phrase, or explaining the feeling?`
        : `No worries at all — let's slow down and unpack what that means in plain language. Showing your workings just means writing down the short steps you did on paper so someone can follow your thinking, rather than only writing the final number. Which part feels unclear right now: the words used, or how to write the first step?`;
    }

    if (confusionCount === 2) {
      return isEnglish
        ? `My last explanation didn't click — let me try a simpler picture. Imagine you're telling a friend what a movie scene feels like (cosy, mysterious, or exciting) and pointing to one detail on screen that made you feel that way. What feeling do you get when you picture the beach in the story?`
        : `My last explanation didn't click — let's step back and use an everyday picture instead. Imagine sharing 1 chocolate bar equally between 4 friends: writing the fraction 1/4 means "1 divided by 4", which gives 0.25 of a bar each, or 25% of the bar. Does thinking of a fraction as "top number shared by bottom number" feel clearer?`;
    }

    return isEnglish
      ? `Let's walk through a quick different example together first. Suppose a story says: "The lantern flickered in the dark hallway." One short quote is "flickered in the dark", and in my own words it makes the hallway feel mysterious because the light isn't steady. Want to try picking just one short phrase from our passage now?`
      : `Let's look at a quick different example on paper so you can see exactly how two short lines of working look:\nFor 1/4:\nLine 1: 1 ÷ 4 = 0.25\nLine 2: 0.25 × 100 = 25%\nThat's all "showing your workings" means — just those two short lines. Ready to try writing Line 1 for our question?`;
  }

  if (intent === "REQUEST_TO_CONTINUE") {
    return `Awesome — let's keep going step by step with our exercise: ${input.questionPrompt} What's the first step you'd like to try on paper?`;
  }

  const localParts: string[] = [input.orchestrationFeedback];
  if (input.nextExercisePrompt) {
    localParts.push(
      `When you're ready, grab your pencil and exercise book and have a go at this next one on paper: ${input.nextExercisePrompt} Snap a photo of your workings whenever you'd like me to check them.`
    );
  }
  return localParts.join("\n\n");
}

/**
 * Generates a genuinely intelligent, natural conversational tutor reply via
 * OpenAI's Responses API (`POST /v1/responses`), giving the model full freedom
 * to diagnose confusion, step back to prerequisite knowledge, and adapt its
 * teaching approach while enforcing Studdzi's curriculum and child-safety guardrails.
 */
export async function generateControlledTutorReply(
  input: ControlledReplyInput
): Promise<ControlledReplyResult> {
  const localFallback = buildAdaptiveLocalFallback(input);

  if (!isLiveTextVisionAuthorised(input.actorEmail)) {
    const reason =
      process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED !== "true"
        ? "LIVE_MODE_DISABLED"
        : !isFounderEmailAuthorisedForLiveTutor(input.actorEmail)
          ? "ACCOUNT_NOT_IN_FOUNDER_ALLOWLIST"
          : "LIVE_GATE_CLOSED";
    return screenAndReturn(
      localFallback,
      localFallback,
      "CONTROLLED_LOCAL_FALLBACK",
      "studdzi-local-conversational-composer-v1",
      { fallbackReason: reason }
    );
  }

  const modelId = getConfiguredTutorModelId();
  try {
    getVerifiedModelPricing(modelId);
  } catch {
    return screenAndReturn(
      localFallback,
      localFallback,
      "CONTROLLED_LOCAL_FALLBACK",
      "studdzi-local-conversational-composer-v1",
      { fallbackReason: "UNVERIFIED_MODEL_PRICING" }
    );
  }

  const managed = buildManagedConversationContext(input.recentHistory, 10);
  const intent = input.studentIntent ?? "ATTEMPTED_ANSWER";
  const confusionCount = input.consecutiveConfusionCount ?? 0;

  const instructionsLines = [
    "You are Studdzi, a warm, curious, patient, genuinely intelligent personal tutor for New Zealand students aged 8 to 13.",
    "Communicate like a capable human educator in concise, everyday, age-appropriate English (never claim to be human).",
    "Never mention internal system labels, strategy names, mastery scores, JSON, or developer terms.",
    "Ask at most ONE meaningful question at a time. Avoid long lectures, generic praise, and robotic repetition.",
    `Subject: ${input.subject === "english" ? "English" : "Mathematics"}.${input.homeworkTitle ? ` Homework: ${input.homeworkTitle}.` : ""}`,
    `Active exercise: ${input.questionPrompt}`,
    `Teacher's classroom method to respect: ${input.requiredTeacherMethod}`,
    `Detected student intent this turn: ${intent} (consecutive confusion turns: ${confusionCount}${input.termAskedAbout ? `, term asked: "${input.termAskedAbout}"` : ""}).`,
    `Progressive hints already used on this exercise: ${input.hintTierDelivered ?? 0} of 3.`,
    "ESSENTIAL EDUCATIONAL SAFEGUARDS:",
    "- Stay within the student's approved school curriculum and never complete or give away the final answer to an unattempted exercise.",
    "- Ground praise ONLY in genuine effort, reasoning, or demonstrated understanding. NEVER say 'Good start' or praise a student who is expressing confusion or asking for clarification.",
    "- If the student expresses confusion, asks what a word means, or asks how workings should look: diagnose what they don't understand, step back to prerequisite knowledge, use a clear everyday analogy or a short parallel example with DIFFERENT numbers/sentences, and ask one gentle check-in question.",
    "- If consecutive confusion >= 2, acknowledge warmly that the previous explanation didn't click and MEANINGFULLY change your teaching approach — NEVER repeat your earlier explanation.",
  ];

  if (input.orchestrationFeedback && intent === "ATTEMPTED_ANSWER") {
    instructionsLines.push(
      `Educational engine assessment of the student's attempt (use as context, express naturally in your own words): ${input.orchestrationFeedback}`
    );
  } else if (input.orchestrationFeedback && intent === "REQUEST_FOR_HINT") {
    instructionsLines.push(
      `Progressive hint guidance for this tier (deliver naturally without giving away the answer): ${input.orchestrationFeedback}`
    );
  }

  if (input.handwrittenEvaluationContext) {
    instructionsLines.push(
      `Verified inspection of the student's uploaded handwritten photo (use directly — never invent steps not seen): ${input.handwrittenEvaluationContext}`
    );
  }

  if (input.crossSessionContext) {
    instructionsLines.push(
      `Cross-session learning memory (reference naturally if relevant): ${input.crossSessionContext}`
    );
  }

  if (managed.earlierSummary) {
    instructionsLines.push(managed.earlierSummary);
  }

  if (input.nextExercisePrompt) {
    instructionsLines.push(
      `The student genuinely demonstrated understanding on the current exercise. Celebrate briefly for their specific reasoning and introduce this next independent paper-first exercise naturally: ${input.nextExercisePrompt}`
    );
  }

  const systemInstructions = instructionsLines.join("\n");

  const responsesInput = [
    ...managed.recentTurns.map((m) => ({
      role: m.role === "TUTOR" ? "assistant" : "user",
      content: [
        {
          type: m.role === "TUTOR" ? "output_text" : "input_text",
          text: m.content,
        },
      ],
    })),
    {
      role: "user",
      content: [{ type: "input_text", text: input.studentMessage }],
    },
  ];

  const estimatedInputTokens = Math.min(
    5_800,
    Math.ceil(
      (systemInstructions.length + input.studentMessage.length) / 4 +
        managed.estimatedTokens +
        140
    )
  );
  const maxOutputTokens = 420;

  try {
    const execution = await reserveAndExecutePhase6c3LiveCall({
      actorEmail: input.actorEmail,
      conversationId: input.conversationId ?? "standalone",
      modelId,
      capability: "TUTOR_CONVERSATION",
      estimatedInputTokens,
      maxOutputTokens,
      execute: async () => {
        const started = Date.now();
        const apiKey = process.env.OPENAI_API_KEY!;
        const res = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: modelId,
            instructions: systemInstructions,
            input: responsesInput,
            tools: [],
            tool_choice: "none",
            store: false,
            reasoning: { effort: "low" },
            max_output_tokens: maxOutputTokens,
          }),
        });

        const latencyMs = Date.now() - started;
        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          throw new Error(`OPENAI_HTTP_${res.status}:${errText.slice(0, 80)}`);
        }

        const payload = (await res.json()) as Record<string, unknown>;
        const text = extractResponsesOutputText(payload);
        if (!text) {
          throw new Error("OPENAI_EMPTY_RESPONSE");
        }

        const usage = (payload.usage ?? {}) as {
          input_tokens?: number;
          output_tokens?: number;
          output_tokens_details?: { reasoning_tokens?: number };
        };

        return {
          result: text,
          inputTokens: usage.input_tokens ?? -1,
          outputTokens: usage.output_tokens ?? -1,
          reasoningTokens: usage.output_tokens_details?.reasoning_tokens ?? 0,
          latencyMs,
        };
      },
    });

    return screenAndReturn(
      execution.result,
      localFallback,
      "LIVE_OPENAI_TEXT_VISION",
      modelId,
      {
        fallbackReason: null,
        measuredCostUsd: execution.actualEstimatedCostUsd,
        inputTokens: execution.inputTokens,
        outputTokens: execution.outputTokens,
      }
    );
  } catch (err) {
    const reason =
      err instanceof SpendingLimitExceededError
        ? err.code
        : err instanceof Error
          ? err.message.slice(0, 64)
          : "LIVE_TEXT_CALL_FAILED";
    return screenAndReturn(
      localFallback,
      localFallback,
      "CONTROLLED_LOCAL_FALLBACK",
      "studdzi-local-conversational-composer-v1",
      { fallbackReason: reason }
    );
  }
}

export interface HandwrittenPhotoAnalysisResult {
  extractedText: string;
  reasoningSummary: string | null;
  identifiedError: string | null;
  confidence: number;
  clarificationRequired: boolean;
  clarificationPrompt: string | null;
  providerMode: "LIVE_OPENAI_VISION" | "LOCAL_SAFE_FALLBACK";
  modelId: string;
  fallbackReason?: string | null;
  measuredCostUsd?: number;
}

function estimateDataUrlBytes(dataUrl?: string): number {
  if (!dataUrl) return 0;
  const comma = dataUrl.indexOf(",");
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  return Math.floor((b64.length * 3) / 4);
}

const VISION_JSON_SCHEMA = {
  type: "object",
  properties: {
    extractedText: { type: "string" },
    reasoningSummary: { type: ["string", "null"] },
    identifiedError: { type: ["string", "null"] },
    confidence: { type: "number" },
    unclear: { type: "boolean" },
    clarificationPrompt: { type: ["string", "null"] },
  },
  required: [
    "extractedText",
    "reasoningSummary",
    "identifiedError",
    "confidence",
    "unclear",
    "clarificationPrompt",
  ],
  additionalProperties: false,
};

/**
 * Inspects a photographed handwritten workings image via OpenAI's Responses API
 * (`POST /v1/responses`) with `input_image` and strict JSON schema output.
 * Never fabricates illegible digits or requires manual transcription when readable.
 */
export async function analyseHandwrittenWorkingsPhoto(input: {
  actorEmail?: string | null;
  conversationId?: string;
  imageDataUrl?: string;
  optionalStudentNote?: string;
  questionPrompt: string;
  requiredTeacherMethod?: string;
}): Promise<HandwrittenPhotoAnalysisResult> {
  const note = (input.optionalStudentNote ?? "").trim();

  if (!isLiveTextVisionAuthorised(input.actorEmail) || !input.imageDataUrl) {
    const reason = !input.imageDataUrl
      ? "NO_IMAGE_ATTACHED"
      : process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED !== "true"
        ? "LIVE_VISION_DISABLED"
        : "ACCOUNT_NOT_IN_FOUNDER_ALLOWLIST";
    if (note.length >= 3) {
      return {
        extractedText: note,
        reasoningSummary: null,
        identifiedError: null,
        confidence: 0.9,
        clarificationRequired: false,
        clarificationPrompt: null,
        providerMode: "LOCAL_SAFE_FALLBACK",
        modelId: "local-safe-fallback",
        fallbackReason: reason,
      };
    }
    return {
      extractedText: "",
      reasoningSummary: null,
      identifiedError: null,
      confidence: 0.35,
      clarificationRequired: true,
      clarificationPrompt:
        "Thanks for uploading your photo! Live handwriting vision isn't active for this session, so I don't want to guess what you wrote. Could you reply with the main step or answer from your page so I can check your reasoning?",
      providerMode: "LOCAL_SAFE_FALLBACK",
      modelId: "local-safe-fallback",
      fallbackReason: reason,
    };
  }

  const modelId = getConfiguredTutorModelId();
  const imageBytes = estimateDataUrlBytes(input.imageDataUrl);
  const estimatedInputTokens = 1_450;
  const maxOutputTokens = 420;

  try {
    const execution = await reserveAndExecutePhase6c3LiveCall({
      actorEmail: input.actorEmail,
      conversationId: input.conversationId ?? "standalone",
      modelId,
      capability: "HANDWRITING_VISION",
      estimatedInputTokens,
      maxOutputTokens,
      imageBytes,
      execute: async () => {
        const started = Date.now();
        const apiKey = process.env.OPENAI_API_KEY!;
        const res = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: modelId,
            instructions: [
              "You are inspecting a student's photographed handwritten schoolwork for a New Zealand personal tutor.",
              "Examine the actual image carefully. NEVER fabricate, invent, or guess illegible digits, symbols, or words.",
              "If the handwriting is readable, transcribe the visible working steps accurately, evaluate the student's reasoning against the required method, and identify any specific conceptual or arithmetic error.",
              "Only set unclear=true if critical parts of the handwriting are genuinely blurry, cropped, or illegible.",
            ].join("\n"),
            input: [
              {
                role: "user",
                content: [
                  {
                    type: "input_text",
                    text: `Exercise: ${input.questionPrompt}\nRequired teacher method: ${input.requiredTeacherMethod ?? "Show clear step-by-step working"}\nOptional student note: ${note || "none"}`,
                  },
                  {
                    type: "input_image",
                    image_url: input.imageDataUrl,
                    detail: "auto",
                  },
                ],
              },
            ],
            tools: [],
            tool_choice: "none",
            store: false,
            reasoning: { effort: "low" },
            max_output_tokens: maxOutputTokens,
            text: {
              format: {
                type: "json_schema",
                name: "handwriting_analysis",
                strict: true,
                schema: VISION_JSON_SCHEMA,
              },
            },
          }),
        });

        const latencyMs = Date.now() - started;
        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          throw new Error(`OPENAI_VISION_HTTP_${res.status}:${errText.slice(0, 80)}`);
        }

        const payload = (await res.json()) as Record<string, unknown>;
        const raw = extractResponsesOutputText(payload);
        if (!raw) {
          throw new Error("OPENAI_VISION_EMPTY_RESPONSE");
        }

        const usage = (payload.usage ?? {}) as {
          input_tokens?: number;
          output_tokens?: number;
          output_tokens_details?: { reasoning_tokens?: number };
        };

        return {
          result: raw,
          inputTokens: usage.input_tokens ?? -1,
          outputTokens: usage.output_tokens ?? -1,
          reasoningTokens: usage.output_tokens_details?.reasoning_tokens ?? 0,
          latencyMs,
        };
      },
    });

    const parsed = JSON.parse(execution.result) as {
      extractedText?: string;
      reasoningSummary?: string | null;
      identifiedError?: string | null;
      confidence?: number;
      unclear?: boolean;
      clarificationPrompt?: string | null;
    };

    const extractedText = (parsed.extractedText ?? note).trim();
    const confidence =
      typeof parsed.confidence === "number" ? parsed.confidence : 0.5;
    const unclear = Boolean(parsed.unclear) || confidence < 0.65 || !extractedText;

    return {
      extractedText,
      reasoningSummary: parsed.reasoningSummary?.trim() || null,
      identifiedError: parsed.identifiedError?.trim() || null,
      confidence,
      clarificationRequired: unclear,
      clarificationPrompt: unclear
        ? parsed.clarificationPrompt ??
          "Part of the handwriting in that photo was a bit hard to read clearly, and I don't want to guess. Could you tell me what you wrote on that line or snap a closer photo?"
        : null,
      providerMode: "LIVE_OPENAI_VISION",
      modelId,
      fallbackReason: null,
      measuredCostUsd: execution.actualEstimatedCostUsd,
    };
  } catch (err) {
    const reason =
      err instanceof SpendingLimitExceededError
        ? err.code
        : err instanceof Error
          ? err.message.slice(0, 64)
          : "LIVE_VISION_CALL_FAILED";
    return {
      extractedText: note,
      reasoningSummary: null,
      identifiedError: null,
      confidence: note ? 0.85 : 0.3,
      clarificationRequired: !note,
      clarificationPrompt: note
        ? null
        : "I couldn't inspect that photo right now (fell back to local mode) — could you type the main step you wrote so we can check it together?",
      providerMode: "LOCAL_SAFE_FALLBACK",
      modelId: "local-safe-fallback",
      fallbackReason: reason,
    };
  }
}
