import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import {
  DeterministicSyntheticVoiceAdapter,
  executeSafeVoiceTurn,
  LiveVoiceDisabledError,
} from "@/modules/voice/voice-architecture";
import {
  defaultVoiceSpendingLedger,
  RECOMMENDED_FOUNDER_VOICE_TEST_BUDGET,
} from "@/modules/voice/voice-spending-ledger";
import { evaluateWorkingsSubmission } from "@/modules/tutor/progressive-hint-engine";

const voiceTurnSchema = z.object({
  utterance: z.string().max(1500),
  questionId: z.string().min(1).max(120).default("maths-3-8-decimal-pct"),
  subject: z.enum(["mathematics", "english"]).default("mathematics"),
  microphoneAvailable: z.boolean().default(true),
  requestedLiveVoice: z.boolean().default(false),
  voiceProfileId: z.string().max(60).default("sage"),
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

  // Enforce separate voice spending ledger pre-check before any turn
  const budgetCheck = defaultVoiceSpendingLedger.checkPreRequest({
    actorAccountId: session.accountId,
    sessionId: data.sessionId,
    operation: "STT",
    modelId: data.requestedLiveVoice
      ? "gpt-4o-mini-transcribe"
      : "studdzi-synthetic-voice-v1",
    audioDurationSeconds: Math.max(2, Math.ceil(data.utterance.length / 15)),
    sessionElapsedSeconds: 60,
    requestedLiveVoice: data.requestedLiveVoice,
  });

  if (!budgetCheck.allowed) {
    return NextResponse.json(
      {
        error: budgetCheck.reason,
        liveVoiceAuthorised: false,
        costGuidance: RECOMMENDED_FOUNDER_VOICE_TEST_BUDGET,
      },
      { status: 403 }
    );
  }

  try {
    const outcome = await executeSafeVoiceTurn({
      simulatedUtterance: data.utterance,
      microphoneAvailable: data.microphoneAvailable,
      requestedLiveVoice: data.requestedLiveVoice,
      voiceProfileId: data.voiceProfileId,
      priorTranscripts: data.priorTranscripts,
      adapter: new DeterministicSyntheticVoiceAdapter(),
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

    return NextResponse.json({
      ...outcome,
      suggestedCharacterState,
      liveVoiceAuthorised: false,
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
