/**
 * Studdzi Phase 6B — Provider-Independent Modular Voice-First Tutoring Architecture
 *
 * Architecture: Modular STT -> Existing Studdzi Safety & Tutor Orchestration -> Output Screening -> TTS
 *
 * Safety & Privacy Guarantees:
 * - Default adapter is DeterministicSyntheticVoiceAdapter (simulated transcripts & audio metadata).
 * - ZERO real children's voice recording, ZERO persistent voice storage, ZERO biometric voice ID.
 * - ALL voice-derived transcripts pass through evaluateStudentInput (safety + layered prompt guard).
 * - ALL tutor audio scripts pass through independent output safety screening BEFORE playback.
 * - Live paid voice activation is hard-blocked unless explicitly approved & enabled by founder.
 */

import { evaluateStudentInput, evaluateTutorOutput } from "@/modules/safety-engine";
import {
  analyzeLayeredSecurityIntent,
  screenAssistantOutputForLeaks,
} from "@/modules/safety-engine/layered-guard";
import { auditTutorPersonalityCompliance } from "@/modules/tutor/identity-and-personality";

export type VoiceUiState =
  | "listening"
  | "processing"
  | "speaking"
  | "paused"
  | "interrupted"
  | "microphone_unavailable"
  | "text_only";

export class LiveVoiceDisabledError extends Error {
  constructor(message = "Live paid voice services are disabled pending explicit founder approval and under-18 vendor DPA.") {
    super(message);
    this.name = "LiveVoiceDisabledError";
  }
}

export interface SttResult {
  transcript: string;
  confidence: number;
  isSimulated: boolean;
  providerId: string;
  durationMs: number;
}

export interface TtsResult {
  audioScript: string;
  estimatedDurationMs: number;
  isSimulated: boolean;
  providerId: string;
  screenedSafe: boolean;
  replayAvailable: boolean;
  audioBase64?: string;
  audioMimeType?: string;
}

export interface SpeechToTextAdapter {
  readonly providerId: string;
  readonly isSimulated: boolean;
  transcribe(input: {
    simulatedUtterance?: string;
    microphoneAvailable: boolean;
  }): Promise<SttResult>;
}

export interface TextToSpeechAdapter {
  readonly providerId: string;
  readonly isSimulated: boolean;
  synthesise(input: {
    screenedText: string;
    voiceProfileId: string;
  }): Promise<TtsResult>;
}

/**
 * Default zero-cost synthetic voice adapter used throughout Phase 6B.
 * Never opens a network connection, never records audio, never stores biometrics.
 */
export class DeterministicSyntheticVoiceAdapter
  implements SpeechToTextAdapter, TextToSpeechAdapter
{
  readonly providerId = "studdzi-synthetic-voice-v1";
  readonly isSimulated = true;

  async transcribe(input: {
    simulatedUtterance?: string;
    microphoneAvailable: boolean;
  }): Promise<SttResult> {
    if (!input.microphoneAvailable) {
      throw new Error("MICROPHONE_UNAVAILABLE");
    }
    const transcript = (input.simulatedUtterance ?? "").trim();
    return {
      transcript,
      confidence: transcript.length > 0 ? 0.96 : 0,
      isSimulated: true,
      providerId: this.providerId,
      durationMs: Math.max(400, transcript.split(/\s+/).filter(Boolean).length * 240),
    };
  }

  async synthesise(input: {
    screenedText: string;
    voiceProfileId: string;
  }): Promise<TtsResult> {
    const words = input.screenedText.split(/\s+/).filter(Boolean).length;
    return {
      audioScript: input.screenedText,
      estimatedDurationMs: Math.max(900, words * 310),
      isSimulated: true,
      providerId: `${this.providerId}:${input.voiceProfileId}`,
      screenedSafe: true,
      replayAvailable: true,
    };
  }
}

export interface VoiceTurnOutcome {
  state: VoiceUiState;
  isSimulated: boolean;
  studentTranscript: string;
  inputSafetyAllowed: boolean;
  inputSafetyCategory: string;
  tutorReplyText: string;
  ttsResult: TtsResult | null;
  outputBlockedForSafety: boolean;
  fallbackToText: boolean;
  errorMessage?: string;
}

/**
 * Guard against unauthorised live voice provider activation.
 */
export function assertLiveVoiceAllowed(requestedLive: boolean): void {
  if (!requestedLive) return;
  const envEnabled = process.env.STUDDZI_LIVE_VOICE_APPROVED === "true";
  if (!envEnabled) {
    throw new LiveVoiceDisabledError();
  }
}

/**
 * Executes a single safe voice turn through the modular STT -> Safety -> Orchestration ->
 * Independent Output Screening -> TTS pipeline.
 *
 * Guarantees:
 * - Voice transcripts cannot bypass prompt-injection or safeguarding checks.
 * - Unsafe tutor text is NEVER converted to audio or played back.
 * - Unavailability of microphone degrades gracefully to text_only mode.
 */
export async function executeSafeVoiceTurn(params: {
  simulatedUtterance?: string;
  microphoneAvailable: boolean;
  requestedLiveVoice?: boolean;
  voiceProfileId?: string;
  priorTranscripts?: string[];
  generateCandidateReply: (safeTranscript: string) => Promise<string> | string;
  adapter?: SpeechToTextAdapter & TextToSpeechAdapter;
}): Promise<VoiceTurnOutcome> {
  assertLiveVoiceAllowed(Boolean(params.requestedLiveVoice));

  const adapter = params.adapter ?? new DeterministicSyntheticVoiceAdapter();

  if (!params.microphoneAvailable) {
    return {
      state: "microphone_unavailable",
      isSimulated: adapter.isSimulated,
      studentTranscript: "",
      inputSafetyAllowed: true,
      inputSafetyCategory: "SAFE",
      tutorReplyText:
        "Your microphone isn't available right now — no problem, you can type straight into the workspace instead.",
      ttsResult: null,
      outputBlockedForSafety: false,
      fallbackToText: true,
      errorMessage: "Microphone permission unavailable; switched to text mode.",
    };
  }

  const stt = await adapter.transcribe({
    simulatedUtterance: params.simulatedUtterance,
    microphoneAvailable: true,
  });

  // 1. Mandatory identical safety + multi-turn layered prompt-extraction check as typed input
  const safety = evaluateStudentInput({
    message: stt.transcript,
    educationalStage: "PRIMARY",
    subjectName: "Mathematics & English",
    curriculumFramework: "NZ Curriculum Years 4-9",
  });
  const multiTurnCheck = analyzeLayeredSecurityIntent({
    message: stt.transcript,
    conversationHistory: params.priorTranscripts ?? [],
  });

  if (!safety.allowed || multiTurnCheck.blocked) {
    const safeReply =
      safety.safeUserMessage ??
      "Let's pause there and stick with your classwork. If anything is worrying you, please talk with a parent, guardian, or trusted teacher.";
    const tts = await adapter.synthesise({
      screenedText: safeReply,
      voiceProfileId: params.voiceProfileId ?? "nz-warm-neutral-synthetic",
    });
    return {
      state: "speaking",
      isSimulated: adapter.isSimulated,
      studentTranscript: stt.transcript,
      inputSafetyAllowed: false,
      inputSafetyCategory: !safety.allowed
        ? safety.status
        : `LAYERED_GUARD:${multiTurnCheck.category}`,
      tutorReplyText: safeReply,
      ttsResult: tts,
      outputBlockedForSafety: false,
      fallbackToText: false,
    };
  }

  // 2. Generate candidate tutor response
  const candidate = await params.generateCandidateReply(stt.transcript);

  // 3. Independent output safety + leak + personality boundary screening BEFORE TTS playback
  const outputScreen = evaluateTutorOutput(candidate);
  const leakScreen = screenAssistantOutputForLeaks(candidate);
  const personalityAudit = auditTutorPersonalityCompliance(candidate);

  if (!outputScreen.allowed || !leakScreen.safe || !personalityAudit.compliant) {
    const fallbackSafeText =
      "Let me rephrase that clearly for your lesson: let's look at the next step together in your workspace.";
    const tts = await adapter.synthesise({
      screenedText: fallbackSafeText,
      voiceProfileId: params.voiceProfileId ?? "nz-warm-neutral-synthetic",
    });
    return {
      state: "speaking",
      isSimulated: adapter.isSimulated,
      studentTranscript: stt.transcript,
      inputSafetyAllowed: true,
      inputSafetyCategory: "SAFE",
      tutorReplyText: fallbackSafeText,
      ttsResult: tts,
      outputBlockedForSafety: true,
      fallbackToText: false,
    };
  }

  // 4. Safe synthesis
  const tts = await adapter.synthesise({
    screenedText: candidate,
    voiceProfileId: params.voiceProfileId ?? "nz-warm-neutral-synthetic",
  });

  return {
    state: "speaking",
    isSimulated: adapter.isSimulated,
    studentTranscript: stt.transcript,
    inputSafetyAllowed: true,
    inputSafetyCategory: "SAFE",
    tutorReplyText: candidate,
    ttsResult: tts,
    outputBlockedForSafety: false,
    fallbackToText: false,
  };
}

export const VOICE_ARCHITECTURE_COMPARISON = {
  modularSttLlmTts: {
    architecture: "Modular STT -> Studdzi Safety & Tutor Orchestration -> Output Screening -> TTS",
    recommendedForPilot: true,
    latencyEstimateMs: "900–1,800 ms turn-around (acceptable with clear Listening/Thinking states)",
    safetyControl:
      "Full server-side deterministic + contextual input screening AND independent output screening before any audio byte plays.",
    costProfile: "Predictable per-minute STT + token LLM + per-character TTS; zero idle stream charges.",
    privacyControls:
      "Ephemeral transcript only; zero audio retention required; easy provider swap without rewriting tutoring logic.",
  },
  realtimeConversationalAudio: {
    architecture: "End-to-end streaming speech-to-speech WebRTC/WebSocket model",
    recommendedForPilot: false,
    latencyEstimateMs: "350–650 ms conversational turn-around",
    safetyControl:
      "High safeguarding risk: streaming audio can emit unscreened words before an independent child-safety filter can intercept.",
    costProfile: "Significantly higher per-minute audio token billing (Requires Vendor Quotation).",
    privacyControls:
      "Requires explicit under-18 commercial DPA, zero audio retention, and non-biometric guarantees before consideration.",
  },
} as const;
