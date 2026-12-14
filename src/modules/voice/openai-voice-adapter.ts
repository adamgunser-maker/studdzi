import {
  LiveVoiceDisabledError,
  type SpeechToTextAdapter,
  type SttResult,
  type TextToSpeechAdapter,
  type TtsResult,
} from "@/modules/voice/voice-architecture";
import {
  defaultVoiceSpendingLedger,
  PROVISIONAL_OPENAI_VOICE_PRICING,
  type PersistentVoiceSpendingLedger,
  type VoiceLimitConfig,
} from "@/modules/voice/voice-spending-ledger";

/**
 * MODULE: OpenAI Modular Voice Adapter (Phase 6C — Checkpoint H)
 * ============================================================================
 * Provisional voice provider: OpenAI ONLY (no ElevenLabs, no Cartesia).
 * Architecture: Controlled Modular STT -> Safety & Educational Orchestration ->
 *               Independent Output Screening -> TTS.
 *
 * Hard Safety Gate:
 * - Refuses to make ANY live network call unless:
 *   1. Explicit founder authorisation is enabled (STUDDZI_LIVE_VOICE_APPROVED=true)
 *   2. A separate voice testing budget (> $0) is configured and has headroom
 *   3. The emergency voice kill switch is OFF
 *   4. Request, session duration, concurrency, and audio duration limits pass
 */

export interface OpenAiVoiceConfig {
  actorAccountId: string;
  sessionId: string;
  sessionElapsedSeconds: number;
  voiceProfileId?: string; // Configurable OpenAI voice (e.g. "coral", "sage", "alloy")
  playbackRate?: number;
  ledger?: PersistentVoiceSpendingLedger;
  limitConfigOverride?: Partial<VoiceLimitConfig>;
}

export const CONFIGURABLE_OPENAI_VOICE_PROFILES = Object.freeze({
  default: {
    id: "sage",
    label: "Warm, calm adult voice (provisional)",
    instructions:
      "Speak in a warm, relaxed, curious, patient tone with clear pronunciation and understated humour. Allow natural conversational pauses. Suitable for New Zealand students aged 8–13.",
  },
  alternativeA: {
    id: "coral",
    label: "Friendly, clear adult voice (provisional)",
    instructions:
      "Speak warmly and clearly at an unhurried pace, encouraging curiosity without sounding childish or overly enthusiastic.",
  },
  alternativeB: {
    id: "alloy",
    label: "Neutral, balanced adult voice (provisional)",
    instructions:
      "Speak calmly and clearly with patient pacing and crisp articulation for maths and reading explanations.",
  },
});

export class OpenAiModularVoiceAdapter
  implements SpeechToTextAdapter, TextToSpeechAdapter
{
  readonly providerId = "openai-modular-voice-v1";
  readonly isSimulated = false;
  private readonly cfg: OpenAiVoiceConfig;
  private readonly ledger: PersistentVoiceSpendingLedger;

  constructor(cfg: OpenAiVoiceConfig) {
    this.cfg = cfg;
    this.ledger = cfg.ledger ?? defaultVoiceSpendingLedger;
  }

  async transcribe(input: {
    simulatedUtterance?: string;
    microphoneAvailable: boolean;
    audioDurationSeconds?: number;
  }): Promise<SttResult> {
    if (!input.microphoneAvailable) {
      throw new Error("MICROPHONE_UNAVAILABLE");
    }

    const durationSec = input.audioDurationSeconds ?? 8;
    const check = this.ledger.checkPreRequest({
      actorAccountId: this.cfg.actorAccountId,
      sessionId: this.cfg.sessionId,
      operation: "STT",
      modelId: PROVISIONAL_OPENAI_VOICE_PRICING.sttModel,
      audioDurationSeconds: durationSec,
      sessionElapsedSeconds: this.cfg.sessionElapsedSeconds,
      requestedLiveVoice: true,
      configOverride: this.cfg.limitConfigOverride,
    });

    if (!check.allowed) {
      throw new LiveVoiceDisabledError(
        check.reason ?? "Live OpenAI STT blocked by voice spending ledger."
      );
    }

    // Live OpenAI HTTP call intentionally deferred behind explicit founder live-budget gate
    throw new LiveVoiceDisabledError(
      "Live OpenAI STT endpoint requires active founder-authorised voice testing session."
    );
  }

  async synthesise(input: {
    screenedText: string;
    voiceProfileId: string;
  }): Promise<TtsResult> {
    const words = input.screenedText.split(/\s+/).filter(Boolean).length;
    const estSeconds = Math.max(2, Math.ceil((words / 145) * 60));

    const check = this.ledger.checkPreRequest({
      actorAccountId: this.cfg.actorAccountId,
      sessionId: this.cfg.sessionId,
      operation: "TTS",
      modelId: PROVISIONAL_OPENAI_VOICE_PRICING.ttsModel,
      audioDurationSeconds: estSeconds,
      sessionElapsedSeconds: this.cfg.sessionElapsedSeconds,
      requestedLiveVoice: true,
      configOverride: this.cfg.limitConfigOverride,
    });

    if (!check.allowed) {
      throw new LiveVoiceDisabledError(
        check.reason ?? "Live OpenAI TTS blocked by voice spending ledger."
      );
    }

    throw new LiveVoiceDisabledError(
      "Live OpenAI TTS endpoint requires active founder-authorised voice testing session."
    );
  }
}
