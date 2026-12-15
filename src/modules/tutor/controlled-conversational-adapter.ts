import { evaluateTutorOutput } from "@/modules/safety-engine";
import { screenAssistantOutputForLeaks } from "@/modules/safety-engine/layered-guard";
import { auditTutorPersonalityCompliance } from "@/modules/tutor/identity-and-personality";
import {
  getVerifiedModelPricing,
  isFounderEmailAuthorisedForLiveTutor,
  reserveAndExecutePhase6c3LiveCall,
  SpendingLimitExceededError,
  VERIFIED_OPENAI_PRICING,
} from "@/lib/ai/pricing-and-spending";

/**
 * MODULE: Controlled Conversational & Multimodal Handwriting Adapter (Phase 6C.3)
 * ============================================================================
 * Verified Model Selection (verified via live GET /v1/models + developers.openai.com
 * on 2026-12-15):
 * - Default configurable model: OpenAI `gpt-6.1-sol` (Standard: $2.00 input /
 *   $0.10 cached input / $10.00 output per 1M tokens; supports text + image input).
 * - Configurable via `STUDDZI_LIVE_TUTOR_MODEL` (must exist in VERIFIED_OPENAI_PRICING
 *   or requests fail closed to local safe fallback).
 *
 * Strict Spending & Governance Gate:
 * - Hard-blocked by default unless `STUDDZI_LIVE_TEXT_VISION_APPROVED === "true"`,
 *   `NODE_ENV !== "production"`, kill switch is inactive, AND the signed-in user
 *   matches `STUDDZI_LIVE_TEXT_VISION_ALLOWED_EMAILS`.
 * - Every live call is reserved & reconciled in PostgreSQL Vault 3 under the
 *   US$0.50 Phase 6C.3 founder allowance (cumulative ceiling US$0.741523 under
 *   the unchanged US$2.00 educational evaluation cap).
 * - Never draws from the separate voice budget (voice remains disabled).
 */

export function getConfiguredTutorModelId(): string {
  const configured = process.env.STUDDZI_LIVE_TUTOR_MODEL?.trim();
  return configured && configured.length > 0 ? configured : "gpt-6.1-sol";
}

export const CONTROLLED_CONVERSATIONAL_MODEL_CONFIG = Object.freeze({
  provider: "openai",
  textModel: "gpt-6.1-sol",
  visionModel: "gpt-6.1-sol",
  highVolumeAlternativeModel: "gpt-6-luna",
  balancedAlternativeModel: "gpt-6.1-terra",
  /** Official verified OpenAI Standard pricing (USD per 1M tokens, verified 2026-12-15) */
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
    handwrittenPhotos * (CONTROLLED_CONVERSATIONAL_MODEL_CONFIG.estimatedVisionImageTokens + 450);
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
  if (actorEmail !== undefined) {
    return isFounderEmailAuthorisedForLiveTutor(actorEmail);
  }
  return Boolean(process.env.STUDDZI_LIVE_TEXT_VISION_ALLOWED_EMAILS?.trim());
}

export interface ManagedConversationContext {
  earlierSummary: string | null;
  recentTurns: Array<{ role: "TUTOR" | "STUDENT"; content: string }>;
  estimatedTokens: number;
}

/**
 * Token-bounded conversational memory manager (Phase 6C.3 — Section 4).
 * Keeps the most recent 10 turns verbatim so the tutor naturally references
 * earlier points in the dialogue, while compacting older turns into a short
 * factual educational summary to control token spend without losing learning context.
 */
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

export interface ControlledReplyInput {
  actorEmail?: string | null;
  conversationId?: string;
  subject: "mathematics" | "english";
  homeworkTitle?: string;
  studentMessage: string;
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
 * Generates a genuinely intelligent, natural conversational tutor reply strictly
 * bounded by Studdzi's curriculum scope, teacher method, progressive hints, and
 * child safeguarding. Uses live OpenAI `gpt-6.1-sol` ONLY when explicitly
 * authorised for the founder account under Phase 6C.3 Vault 3 spending controls.
 */
export async function generateControlledTutorReply(
  input: ControlledReplyInput
): Promise<ControlledReplyResult> {
  const lower = input.studentMessage.toLowerCase();
  const isQuestion =
    input.studentMessage.trim().endsWith("?") ||
    /\b(why|how|what does|can you explain|don't understand|confused|another way)\b/.test(
      lower
    );

  const localParts: string[] = [];
  if (isQuestion && input.strategyAdapted) {
    localParts.push(
      "That's a really fair question — let's look at it from a fresh angle so it makes sense."
    );
  }
  localParts.push(input.orchestrationFeedback);

  if (input.nextExercisePrompt) {
    localParts.push(
      `When you're ready, grab your pencil and exercise book and have a go at this next one on paper: ${input.nextExercisePrompt} Snap a photo of your workings whenever you'd like me to check them.`
    );
  }

  const localFallback = localParts.join("\n\n");

  if (!isLiveTextVisionAuthorised(input.actorEmail)) {
    const reason =
      process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED !== "true"
        ? "LIVE_MODE_DISABLED"
        : !isFounderEmailAuthorisedForLiveTutor(input.actorEmail)
          ? "ACCOUNT_NOT_IN_FOUNDER_ALLOWLIST"
          : "LIVE_GATE_CLOSED";
    return screenAndReturn(
      localFallback,
      input.orchestrationFeedback,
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
      input.orchestrationFeedback,
      "CONTROLLED_LOCAL_FALLBACK",
      "studdzi-local-conversational-composer-v1",
      { fallbackReason: "UNVERIFIED_MODEL_PRICING" }
    );
  }

  const managed = buildManagedConversationContext(input.recentHistory, 10);
  const systemLines = [
    "You are Studdzi, a warm, calm, genuinely intelligent personal tutor for New Zealand students aged 8 to 13.",
    "Respond naturally and directly to what the student just asked or tried — including unexpected questions, misunderstandings, or requests for a different explanation.",
    "Never sound robotic or repeat canned phrases. Use clear, encouraging, everyday English.",
    "Never mention internal system labels, strategy names, mastery percentages, JSON, or developer terms.",
    `Subject: ${input.subject === "english" ? "English" : "Mathematics"}.${input.homeworkTitle ? ` Homework: ${input.homeworkTitle}.` : ""}`,
    `Current exercise: ${input.questionPrompt}`,
    `Required teacher classroom method (must be respected): ${input.requiredTeacherMethod}`,
    `Progressive hint tier already delivered on this exercise: ${input.hintTierDelivered ?? 0} of 3.`,
    `Authoritative educational orchestration guidance (honour this pedagogical direction without contradicting curriculum or giving away unattempted answers): ${input.orchestrationFeedback}`,
  ];

  if (input.handwrittenEvaluationContext) {
    systemLines.push(
      `Verified inspection of the student's uploaded handwritten photo (use this directly — do not invent steps not seen): ${input.handwrittenEvaluationContext}`
    );
  }

  if (input.crossSessionContext) {
    systemLines.push(
      `Relevant learning memory from this student's previous sessions (reference naturally if helpful so they never have to re-explain): ${input.crossSessionContext}`
    );
  }

  if (managed.earlierSummary) {
    systemLines.push(managed.earlierSummary);
  }

  systemLines.push(
    input.nextExercisePrompt
      ? `The student demonstrated understanding on the current exercise. Celebrate briefly and introduce this next independent paper-first exercise naturally: ${input.nextExercisePrompt}`
      : "Never give away the final answer to an unattempted problem. Guide the student's next step and encourage pencil-and-paper working where helpful. Keep replies focused (2 to 5 concise sentences)."
  );

  const systemPrompt = systemLines.join("\n");
  const messages = [
    { role: "system", content: systemPrompt },
    ...managed.recentTurns.map((m) => ({
      role: m.role === "TUTOR" ? "assistant" : "user",
      content: m.content,
    })),
    { role: "user", content: input.studentMessage },
  ];

  const estimatedInputTokens = Math.min(
    5_800,
    Math.ceil(
      (systemPrompt.length + input.studentMessage.length) / 4 +
        managed.estimatedTokens +
        120
    )
  );
  const maxOutputTokens = 360;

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
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: modelId,
            messages,
            max_completion_tokens: maxOutputTokens,
          }),
        });

        const latencyMs = Date.now() - started;
        if (!res.ok) {
          throw new Error(`OPENAI_HTTP_${res.status}`);
        }

        const payload = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          usage?: {
            prompt_tokens?: number;
            completion_tokens?: number;
            completion_tokens_details?: { reasoning_tokens?: number };
          };
        };

        const text = payload.choices?.[0]?.message?.content?.trim() ?? "";
        if (!text) {
          throw new Error("OPENAI_EMPTY_RESPONSE");
        }

        return {
          result: text,
          inputTokens: payload.usage?.prompt_tokens ?? -1,
          outputTokens: payload.usage?.completion_tokens ?? -1,
          reasoningTokens:
            payload.usage?.completion_tokens_details?.reasoning_tokens ?? 0,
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
      input.orchestrationFeedback,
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

/**
 * Inspects a photographed handwritten workings image without ever fabricating
 * illegible steps or image coordinates. In authorised Phase 6C.3 founder mode,
 * inspects the actual photograph via OpenAI `gpt-6.1-sol` Vision under Vault 3
 * spending controls and only asks for clarification when genuinely unclear.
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
  const maxOutputTokens = 360;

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
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: modelId,
            response_format: { type: "json_object" },
            max_completion_tokens: maxOutputTokens,
            messages: [
              {
                role: "system",
                content: [
                  "You are inspecting a student's photographed handwritten schoolwork for a New Zealand personal tutor.",
                  "Examine the actual image carefully. NEVER fabricate, invent, or guess illegible digits, symbols, or words.",
                  "If the handwriting is readable, transcribe the visible working steps accurately, evaluate the student's reasoning against the required method, and identify any specific conceptual or arithmetic error.",
                  "Only set unclear=true if critical parts of the handwriting are genuinely blurry, cropped, or illegible.",
                  'Return strict JSON with keys: {"extractedText": string, "reasoningSummary": string, "identifiedError": string | null, "confidence": number (0..1), "unclear": boolean, "clarificationPrompt": string | null}.',
                ].join("\n"),
              },
              {
                role: "user",
                content: [
                  {
                    type: "text",
                    text: `Exercise: ${input.questionPrompt}\nRequired teacher method: ${input.requiredTeacherMethod ?? "Show clear step-by-step working"}\nOptional student note: ${note || "none"}`,
                  },
                  { type: "image_url", image_url: { url: input.imageDataUrl } },
                ],
              },
            ],
          }),
        });

        const latencyMs = Date.now() - started;
        if (!res.ok) {
          throw new Error(`OPENAI_VISION_HTTP_${res.status}`);
        }

        const payload = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
          usage?: {
            prompt_tokens?: number;
            completion_tokens?: number;
            completion_tokens_details?: { reasoning_tokens?: number };
          };
        };

        const raw = payload.choices?.[0]?.message?.content ?? "";
        if (!raw) {
          throw new Error("OPENAI_VISION_EMPTY_RESPONSE");
        }

        return {
          result: raw,
          inputTokens: payload.usage?.prompt_tokens ?? -1,
          outputTokens: payload.usage?.completion_tokens ?? -1,
          reasoningTokens:
            payload.usage?.completion_tokens_details?.reasoning_tokens ?? 0,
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
