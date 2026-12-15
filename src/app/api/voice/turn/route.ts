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
import { evaluateWorkingsSubmission } from "@/modules/tutor/progressive-hint-engine";

const voiceTurnSchema = z.object({
  utterance: z.string().max(1500),
  questionId: z.string().min(1).max(120).default("maths-3-8-decimal-pct"),
  subject: z.enum(["mathematics", "english"]).default("mathematics"),
  microphoneAvailable: z.boolean().default(true),
  requestedLiveVoice: z.boolean().default(false),
  voiceProfileId: z.enum(["coral", "sage", "alloy"]).default("coral"),
  sessionId: z.string().max(120).default("sandbox-voice-session"),
  priorTranscripts: z.array(z.string().max(500)).max(12).optional(),
});

export async function POST(request: NextRequest) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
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

  if (data.requestedLiveVoice && !limitCfg.founderAuthorised) {
    return NextResponse.json(
      {
        error:
          "FOUNDER_VOICE_AUTHORISATION_REQUIRED: Live paid voice calls are blocked until a separate voice testing budget is authorised.",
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

  try {
    const outcome = await executeSafeVoiceTurn({
      simulatedUtterance: data.utterance,
      microphoneAvailable: data.microphoneAvailable,
      requestedLiveVoice: data.requestedLiveVoice,
      voiceProfileId: data.voiceProfileId,
      priorTranscripts: data.priorTranscripts,
      adapter,
      generateCandidateReply: async (safeTranscript) => {
        if (!session.studentProfileId) {
          return "Let's look at the next step together in your workspace.";
        }
        const review = evaluateWorkingsSubmission({
          studentProfileId: session.studentProfileId,
          questionId: data.questionId,
          subject: data.subject,
          submissionModality: "voice_transcript",
          extractedWorkingsText: safeTranscript,
        });
        return review.feedbackText;
      },
    });

    const suggestedCharacterState = !outcome.inputSafetyAllowed
      ? "reassuring"
      : outcome.state === "microphone_unavailable"
      ? "understanding"
      : "explaining";

    const ledgerSnap = defaultVoiceSpendingLedger.readSnapshot();

    return NextResponse.json({
      ...outcome,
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
