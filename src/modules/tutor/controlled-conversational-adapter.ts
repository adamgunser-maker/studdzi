import { evaluateTutorOutput } from "@/modules/safety-engine";
import { screenAssistantOutputForLeaks } from "@/modules/safety-engine/layered-guard";
import { auditTutorPersonalityCompliance } from "@/modules/tutor/identity-and-personality";

/**
 * MODULE: Controlled Conversational & Multimodal Handwriting Adapter (Phase 6C.2)
 * ============================================================================
 * Model Selection:
 * - Default text & multimodal vision model: OpenAI `gpt-6.1-sol`
 *   (chosen per current model defaults; cheap high-volume alternative `gpt-6-luna`).
 *
 * Strict Spending & Governance Gate:
 * - Live paid text & vision calls are HARD-BLOCKED by default unless
 *   `STUDDZI_LIVE_TEXT_VISION_APPROVED === "true"` in a non-production environment.
 * - Never draws from the separate voice budget or educational evaluation budget
 *   without explicit founder authorisation.
 * - Orchestration engine remains strictly authoritative over curriculum scope,
 *   teacher method, hint tier, mastery evidence, and safeguarding.
 */

export const CONTROLLED_CONVERSATIONAL_MODEL_CONFIG = Object.freeze({
  provider: "openai",
  textModel: "gpt-6.1-sol",
  visionModel: "gpt-6.1-sol",
  highVolumeAlternativeModel: "gpt-6-luna",
  /** Provisional estimated USD per 1M tokens — must be verified against live billing */
  estimatedInputUsdPer1M: 2.5,
  estimatedOutputUsdPer1M: 10.0,
  estimatedVisionImageTokens: 850,
  pricingStatus: "ESTIMATED_PENDING_LIVE_BILLING_VERIFICATION" as const,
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
  handwrittenPhotos = 2
): ConversationalSessionCostEstimate {
  const cfg = CONTROLLED_CONVERSATIONAL_MODEL_CONFIG;
  // Representative tutoring turn: ~900 input tokens (system + context + history), ~220 output tokens
  const textInputTokens = textTurns * 900;
  const textOutputTokens = textTurns * 220;
  const textCost =
    (textInputTokens / 1_000_000) * cfg.estimatedInputUsdPer1M +
    (textOutputTokens / 1_000_000) * cfg.estimatedOutputUsdPer1M;

  // Handwritten photo inspection: ~850 image tokens + ~400 prompt tokens, ~250 output tokens
  const visionInputTokens = handwrittenPhotos * (cfg.estimatedVisionImageTokens + 400);
  const visionOutputTokens = handwrittenPhotos * 250;
  const visionCost =
    (visionInputTokens / 1_000_000) * cfg.estimatedInputUsdPer1M +
    (visionOutputTokens / 1_000_000) * cfg.estimatedOutputUsdPer1M;

  return {
    textTurns,
    handwrittenPhotos,
    textModel: cfg.textModel,
    visionModel: cfg.visionModel,
    estimatedTextCostUsd: Number(textCost.toFixed(6)),
    estimatedVisionCostUsd: Number(visionCost.toFixed(6)),
    estimatedTotalSessionUsd: Number((textCost + visionCost).toFixed(6)),
    costBasis: "ESTIMATED",
    disclaimer:
      "Estimated using provisional per-token assumptions for gpt-6.1-sol. Live paid text and vision calls remain disabled ($0.00 spent) pending explicit founder authorisation.",
  };
}

export function isLiveTextVisionAuthorised(): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED === "true" &&
    Boolean(process.env.OPENAI_API_KEY)
  );
}

export interface ControlledReplyInput {
  subject: "mathematics" | "english";
  studentMessage: string;
  questionPrompt: string;
  requiredTeacherMethod: string;
  orchestrationFeedback: string;
  selectedStrategyName: string;
  strategyAdapted: boolean;
  nextExercisePrompt?: string | null;
  recentHistory: Array<{ role: "TUTOR" | "STUDENT"; content: string }>;
}

export interface ControlledReplyResult {
  replyText: string;
  providerMode: "LIVE_OPENAI_TEXT_VISION" | "CONTROLLED_LOCAL_FALLBACK";
  modelId: string;
  screenedSafe: boolean;
}

function screenAndReturn(
  candidate: string,
  fallback: string,
  providerMode: ControlledReplyResult["providerMode"],
  modelId: string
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
    };
  }
  return {
    replyText: candidate,
    providerMode,
    modelId,
    screenedSafe: true,
  };
}

/**
 * Generates a natural, warm, student-friendly conversational reply strictly
 * bounded by Studdzi's orchestration decision. Never reveals answers prematurely
 * or exposes internal strategy IDs, mastery scores, or developer terms.
 */
export async function generateControlledTutorReply(
  input: ControlledReplyInput
): Promise<ControlledReplyResult> {
  // Deterministic safe natural composition (zero paid API cost)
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

  if (!isLiveTextVisionAuthorised()) {
    return screenAndReturn(
      localFallback,
      input.orchestrationFeedback,
      "CONTROLLED_LOCAL_FALLBACK",
      "studdzi-local-conversational-composer-v1"
    );
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY!;
    const messages = [
      {
        role: "system",
        content: [
          "You are Studdzi, a warm, calm, encouraging personal tutor for New Zealand students aged 8 to 13.",
          "Speak naturally like a patient human tutor in plain English. Never use developer terms, strategy names, mastery percentages, or internal system labels.",
          `Subject: ${input.subject}. Current exercise: ${input.questionPrompt}.`,
          `Required classroom method: ${input.requiredTeacherMethod}.`,
          `Authoritative educational decision you MUST honour without overriding: ${input.orchestrationFeedback}`,
          input.nextExercisePrompt
            ? `Introduce this next independent paper-first exercise naturally: ${input.nextExercisePrompt}`
            : "Encourage the student to try the next step in their physical exercise book with a pencil.",
          "Never give away the final answer to an unattempted problem. Keep your reply concise (2 to 4 short sentences).",
        ].join("\n"),
      },
      ...input.recentHistory.slice(-6).map((m) => ({
        role: m.role === "TUTOR" ? "assistant" : "user",
        content: m.content,
      })),
      { role: "user", content: input.studentMessage },
    ];

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: CONTROLLED_CONVERSATIONAL_MODEL_CONFIG.textModel,
        messages,
        max_completion_tokens: 260,
      }),
    });

    if (!res.ok) {
      return screenAndReturn(
        localFallback,
        input.orchestrationFeedback,
        "CONTROLLED_LOCAL_FALLBACK",
        "studdzi-local-conversational-composer-v1"
      );
    }

    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = payload.choices?.[0]?.message?.content?.trim();
    if (!text) {
      return screenAndReturn(
        localFallback,
        input.orchestrationFeedback,
        "CONTROLLED_LOCAL_FALLBACK",
        "studdzi-local-conversational-composer-v1"
      );
    }

    return screenAndReturn(
      text,
      localFallback,
      "LIVE_OPENAI_TEXT_VISION",
      CONTROLLED_CONVERSATIONAL_MODEL_CONFIG.textModel
    );
  } catch {
    return screenAndReturn(
      localFallback,
      input.orchestrationFeedback,
      "CONTROLLED_LOCAL_FALLBACK",
      "studdzi-local-conversational-composer-v1"
    );
  }
}

export interface HandwrittenPhotoAnalysisResult {
  extractedText: string;
  confidence: number;
  clarificationRequired: boolean;
  clarificationPrompt: string | null;
  providerMode: "LIVE_OPENAI_VISION" | "LOCAL_SAFE_FALLBACK";
}

/**
 * Inspects a photographed handwritten workings image without ever fabricating
 * illegible steps or image coordinates. Hard-blocked from paid API calls unless
 * explicit founder authorisation is enabled in development.
 */
export async function analyseHandwrittenWorkingsPhoto(input: {
  imageDataUrl?: string;
  optionalStudentNote?: string;
  questionPrompt: string;
}): Promise<HandwrittenPhotoAnalysisResult> {
  const note = (input.optionalStudentNote ?? "").trim();

  if (!isLiveTextVisionAuthorised() || !input.imageDataUrl) {
    if (note.length >= 3) {
      return {
        extractedText: note,
        confidence: 0.9,
        clarificationRequired: false,
        clarificationPrompt: null,
        providerMode: "LOCAL_SAFE_FALLBACK",
      };
    }
    return {
      extractedText: "",
      confidence: 0.35,
      clarificationRequired: true,
      clarificationPrompt:
        "Thanks for uploading your photo! Live handwriting vision isn't turned on yet in this sandbox, so I don't want to guess what you wrote. Could you reply with the main step or answer from your page so I can check your reasoning?",
      providerMode: "LOCAL_SAFE_FALLBACK",
    };
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY!;
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: CONTROLLED_CONVERSATIONAL_MODEL_CONFIG.visionModel,
        response_format: { type: "json_object" },
        max_completion_tokens: 260,
        messages: [
          {
            role: "system",
            content:
              'Read the student handwritten workings for the question carefully. Never invent or guess illegible digits or words. Return strict JSON: {"extractedText": string, "confidence": number (0..1), "unclear": boolean, "clarificationPrompt": string | null}.',
          },
          {
            role: "user",
            content: [
              { type: "text", text: `Question: ${input.questionPrompt}. Student note: ${note || "none"}.` },
              { type: "image_url", image_url: { url: input.imageDataUrl } },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      return {
        extractedText: note,
        confidence: note ? 0.85 : 0.3,
        clarificationRequired: !note,
        clarificationPrompt: note
          ? null
          : "I couldn't inspect that photo right now — could you type the line you wrote so we can check it together?",
        providerMode: "LOCAL_SAFE_FALLBACK",
      };
    }

    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = payload.choices?.[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw) as {
      extractedText?: string;
      confidence?: number;
      unclear?: boolean;
      clarificationPrompt?: string | null;
    };

    const extractedText = (parsed.extractedText ?? note).trim();
    const confidence = typeof parsed.confidence === "number" ? parsed.confidence : 0.5;
    const unclear = Boolean(parsed.unclear) || confidence < 0.72 || !extractedText;

    return {
      extractedText,
      confidence,
      clarificationRequired: unclear,
      clarificationPrompt: unclear
        ? parsed.clarificationPrompt ??
          "Part of the handwriting was a bit tricky to read — could you tell me what you wrote on that line?"
        : null,
      providerMode: "LIVE_OPENAI_VISION",
    };
  } catch {
    return {
      extractedText: note,
      confidence: note ? 0.85 : 0.3,
      clarificationRequired: !note,
      clarificationPrompt: note
        ? null
        : "I couldn't read that image clearly — could you type the step you wrote?",
      providerMode: "LOCAL_SAFE_FALLBACK",
    };
  }
}
