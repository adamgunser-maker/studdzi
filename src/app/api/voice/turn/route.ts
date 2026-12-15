import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import {
  DeterministicSyntheticVoiceAdapter,
  executeSafeVoiceTurn,
  LiveVoiceDisabledError,
} from "@/modules/voice/voice-architecture";
import { OpenAiModularVoiceAdapter } from "@/modules/voice/openai-voice-adapter";
import {
  defaultVoiceSpendingLedger,
  getDefaultVoiceLimitConfig,
  RECOMMENDED_FOUNDER_VOICE_TEST_BUDGET,
} from "@/modules/voice/voice-spending-ledger";
import {
  evaluateWorkingsSubmission,
  getHintState,
  requestProgressiveHint,
} from "@/modules/tutor/progressive-hint-engine";
import { runAdaptiveStudyRelayStep } from "@/modules/tutor/study-relay-engine";

const voiceTurnSchema = z.object({
  utterance: z.string().max(1500).default(""),
  audioBase64: z.string().max(4_000_000).optional(),
  audioMimeType: z.string().max(80).optional(),
  audioDurationSeconds: z.number().min(0.5).max(45).optional(),
  questionId: z.string().min(1).max(120).default("maths-3-8-decimal-pct"),
  subject: z.enum(["mathematics", "english"]).default("mathematics"),
  subjectId: z.string().min(1).max(120).optional(),
  objectiveId: z.string().min(1).max(120).optional(),
  relayId: z.string().min(1).max(120).optional(),
  action: z
    .enum(["ANSWER", "HINT", "EXPLAIN_ANOTHER_WAY", "RETRIEVAL_CHECK"])
    .default("ANSWER"),
  microphoneAvailable: z.boolean().default(true),
  requestedLiveVoice: z.boolean().default(false),
  voiceProfileId: z.enum(["coral", "sage", "alloy"]).default("coral"),
  sessionId: z.string().max(120).default("sandbox-voice-session"),
  priorTranscripts: z.array(z.string().max(500)).max(12).optional(),
});

function inferSuggestedVisualTool(
  subject: "mathematics" | "english",
  transcript: string,
  misconceptionDetected: boolean
): string | null {
  const lower = transcript.toLowerCase();
  if (subject === "english") {
    if (/\b(vocab|word|meaning|glistened|faded)\b/.test(lower)) return "vocabulary";
    if (/\b(paragraph|sentence|write|draft)\b/.test(lower)) return "paragraph";
    if (/\b(other|another|different|view|interpret)\b/.test(lower)) return "another_view";
    return "reading";
  }
  if (/\b(number line|between|half|quarter)\b/.test(lower)) return "number-line";
  if (/\b(place value|tenths|hundredths|thousandths)\b/.test(lower)) return "place-value";
  if (/\b(ratio|proportion|share)\b/.test(lower)) return "ratio-bars";
  if (/\b(coord|plot|grid|axis|x and y)\b/.test(lower)) return "coordinates";
  if (/\b(triangle|angle|180|geometry)\b/.test(lower)) return "geometry";
  if (misconceptionDetected) return "number-line";
  return "fraction-decimal-pct";
}

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }
  if (!session.isSynthetic || session.role !== "STUDENT" ||
    !["maya.synthetic@studdzi.demo", "leo.synthetic@studdzi.demo"].includes(session.email)) {
    return NextResponse.json(
      { error: "Voice workspace is restricted to the fictional founder test students." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = voiceTurnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid voice turn payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const limitCfg = getDefaultVoiceLimitConfig();
  const allowedLiveEmails = (process.env.STUDDZI_LIVE_VOICE_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const sessionAuthorisedForLiveVoice =
    process.env.NODE_ENV !== "production" &&
    limitCfg.founderAuthorised &&
    allowedLiveEmails.includes(session.email.toLowerCase());

  if (data.requestedLiveVoice && !sessionAuthorisedForLiveVoice) {
    return NextResponse.json(
      {
        error:
          "FOUNDER_VOICE_AUTHORISATION_REQUIRED: Live paid voice calls are restricted to explicitly authorised founder testing sessions in development.",
        liveVoiceAuthorised: false,
        costGuidance: RECOMMENDED_FOUNDER_VOICE_TEST_BUDGET,
      },
      { status: 403 }
    );
  }

  const adapter = data.requestedLiveVoice
    ? new OpenAiModularVoiceAdapter({
        actorAccountId: session.accountId,
        sessionId: data.sessionId,
        sessionElapsedSeconds: 60,
        voiceProfileId: data.voiceProfileId,
        ledger: defaultVoiceSpendingLedger,
      })
    : new DeterministicSyntheticVoiceAdapter();

  let effectiveUtterance = data.utterance.trim();

  // If browser microphone recorded live audio and live voice is authorised,
  // transcribe real audio via OpenAI gpt-4o-mini-transcribe before safety + orchestration!
  if (
    data.audioBase64 &&
    data.requestedLiveVoice &&
    adapter instanceof OpenAiModularVoiceAdapter
  ) {
    try {
      const audioBuffer = Buffer.from(data.audioBase64, "base64");
      const ext = data.audioMimeType?.includes("mp4")
        ? "m4a"
        : data.audioMimeType?.includes("wav")
        ? "wav"
        : "webm";
      const sttRes = await adapter.transcribe({
        microphoneAvailable: data.microphoneAvailable,
        audioBuffer,
        audioFilename: `founder-turn.${ext}`,
        audioMimeType: data.audioMimeType ?? "audio/webm",
        audioDurationSeconds: data.audioDurationSeconds ?? 6,
      });
      if (sttRes.transcript) {
        effectiveUtterance = sttRes.transcript;
      }
    } catch (err) {
      if (err instanceof LiveVoiceDisabledError) {
        return NextResponse.json(
          {
            error: err.message,
            liveVoiceAuthorised: false,
            costGuidance: RECOMMENDED_FOUNDER_VOICE_TEST_BUDGET,
          },
          { status: 403 }
        );
      }
      return NextResponse.json(
        { error: "Unable to transcribe audio. Please type your thought instead." },
        { status: 500 }
      );
    }
  }

  // Orchestration telemetry captured from the real Vault 1 adaptive engine
  let selectedStrategy: string | null = null;
  let strategyRationale: string | null = null;
  let strategyAdapted = false;
  let persistedRelayId: string | null = data.relayId ?? null;
  let resultingLearningState: string | null = null;
  let nextRetrievalDueAt: string | null = null;
  let misconceptionDetected = false;
  let suggestedVisualTool: string | null = null;
  let suggestedCharacterState:
    | "listening"
    | "thinking"
    | "explaining"
    | "encouraging"
    | "reassuring"
    | "understanding" = "explaining";

  try {
    const outcome = await executeSafeVoiceTurn({
      simulatedUtterance: effectiveUtterance,
      microphoneAvailable: data.microphoneAvailable,
      requestedLiveVoice: data.requestedLiveVoice,
      voiceProfileId: data.voiceProfileId,
      priorTranscripts: data.priorTranscripts,
      adapter,
      generateCandidateReply: async (safeTranscript) => {
        const lower = safeTranscript.toLowerCase();
        const asksForHint =
          data.action === "HINT" ||
          /\b(hint|clue|stuck|help me start)\b/.test(lower);
        const asksAnotherWay =
          data.action === "EXPLAIN_ANOTHER_WAY" ||
          /\b(another way|don't get it|confused|explain again)\b/.test(lower);

        // 1. Progressive hint path (server-enforced scaffolding)
        if (asksForHint && session.studentProfileId) {
          const hint = requestProgressiveHint({
            studentProfileId: session.studentProfileId,
            questionId: data.questionId,
          });
          suggestedCharacterState = "reassuring";
          suggestedVisualTool = inferSuggestedVisualTool(
            data.subject,
            safeTranscript,
            true
          );
          return hint.message;
        }

        // 2. Real workings & misconception evaluation
        let workingsFeedback = "";
        if (session.studentProfileId) {
          const review = evaluateWorkingsSubmission({
            studentProfileId: session.studentProfileId,
            questionId: data.questionId,
            subject: data.subject,
            submissionModality: "voice_transcript",
            extractedWorkingsText: safeTranscript,
          });
          workingsFeedback = review.feedbackText;
          misconceptionDetected =
            review.category === "CONCEPTUAL_MISUNDERSTANDING" ||
            review.category === "CORRECT_ANSWER_UNSUPPORTED_METHOD" ||
            review.category === "CORRECT_METHOD_ARITHMETIC_ERROR";
          if (review.category === "CORRECT_ANSWER_AND_METHOD") {
            suggestedCharacterState = "encouraging";
          } else if (misconceptionDetected) {
            suggestedCharacterState = "reassuring";
          }
        }

        // 3. Connect directly to the real Vault 1 Educational Orchestration & SLM Strategy Engine
        if (
          session.role === "STUDENT" &&
          session.studentProfileId &&
          data.subjectId &&
          data.objectiveId
        ) {
          try {
            const hintState = getHintState(
              session.studentProfileId,
              data.questionId
            );
            const relayAction =
              asksAnotherWay
                ? "EXPLAIN_ANOTHER_WAY"
                : data.action === "RETRIEVAL_CHECK"
                ? "RETRIEVAL_CHECK"
                : "ANSWER";

            const relayStep = await runAdaptiveStudyRelayStep(session, {
              studentProfileId: session.studentProfileId,
              subjectId: data.subjectId,
              objectiveId: data.objectiveId,
              relayId: data.relayId,
              questionId: data.questionId,
              action: relayAction,
              studentAnswer: safeTranscript,
              hintsUsedOnItem: hintState.totalHintsDelivered,
              studentFeedback: misconceptionDetected
                ? { madeSense: false }
                : undefined,
            });

            selectedStrategy = relayStep.slmDecision.strategyKey;
            strategyRationale = relayStep.slmDecision.rationale;
            strategyAdapted = Boolean(misconceptionDetected || asksAnotherWay);
            persistedRelayId = relayStep.relayId;
            resultingLearningState =
              relayStep.masteryState?.learningState ??
              relayStep.retentionSnapshot.effectiveLearningState;
            nextRetrievalDueAt =
              relayStep.masteryState?.nextRetrievalDueAt?.toISOString() ?? null;

            suggestedVisualTool = inferSuggestedVisualTool(
              data.subject,
              safeTranscript,
              misconceptionDetected
            );

            const slmGuidance = relayStep.evaluation?.feedbackText ??
              `Let's use ${relayStep.slmDecision.strategyName.toLowerCase()}. ${relayStep.slmDecision.rationale}`;
            if (workingsFeedback && strategyAdapted) {
              return `${workingsFeedback} Let's switch our approach using ${relayStep.slmDecision.strategyKey.replace(/-/g, " ")}: ${slmGuidance}`;
            }
            return workingsFeedback || slmGuidance;
          } catch {
            throw new Error("Educational orchestration failed; no spoken response was requested.");
          }
        }

        suggestedVisualTool = inferSuggestedVisualTool(
          data.subject,
          safeTranscript,
          misconceptionDetected
        );
        return (
          workingsFeedback ||
          "Tell me what first step you tried on paper, and we will work through it together."
        );
      },
    });

    if (!outcome.inputSafetyAllowed) {
      suggestedCharacterState = "reassuring";
    } else if (outcome.state === "microphone_unavailable") {
      suggestedCharacterState = "understanding";
    }

    const ledgerSnap = defaultVoiceSpendingLedger.readSnapshot();

    return NextResponse.json({
      ...outcome,
      orchestration: {
        connectedToVault1Relay: Boolean(persistedRelayId),
        relayId: persistedRelayId,
        selectedStrategy,
        strategyRationale,
        strategyAdapted,
        misconceptionDetected,
        resultingLearningState,
        nextRetrievalDueAt,
        suggestedVisualTool,
      },
      suggestedCharacterState,
      liveVoiceAuthorised: limitCfg.founderAuthorised,
      voiceLedgerSummary: {
        approvedBudgetUsd: limitCfg.approvedVoiceBudgetUsd,
        measuredSpendUsd: ledgerSnap.totalMeasuredSpendUsd,
        remainingUsd: Number(
          Math.max(
            0,
            limitCfg.approvedVoiceBudgetUsd - ledgerSnap.totalMeasuredSpendUsd
          ).toFixed(6)
        ),
      },
    });
  } catch (err) {
    if (err instanceof LiveVoiceDisabledError) {
      return NextResponse.json(
        {
          error: err.message,
          liveVoiceAuthorised: false,
          costGuidance: RECOMMENDED_FOUNDER_VOICE_TEST_BUDGET,
        },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { error: "Unable to process voice turn safely." },
      { status: 500 }
    );
  }
}
