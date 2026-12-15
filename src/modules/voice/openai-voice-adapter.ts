import {
  LiveVoiceDisabledError,
  type SpeechToTextAdapter,
  type SttResult,
  type TextToSpeechAdapter,
  type TtsResult,
} from "@/modules/voice/voice-architecture";
import {
  defaultVoiceSpendingLedger,
  estimateModularAudioCostUsd,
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
  voiceProfileId?: string; // Configurable OpenAI voice ("sage" | "coral" | "alloy")
  playbackRate?: number;
  ledger?: PersistentVoiceSpendingLedger;
  limitConfigOverride?: Partial<VoiceLimitConfig>;
}

export const CONFIGURABLE_OPENAI_VOICE_PROFILES = Object.freeze({
  sage: {
    id: "sage",
    label: "Sage — Warm, calm adult voice (provisional)",
    instructions:
      "Speak in a warm, relaxed, curious, patient adult voice with clear pronunciation and understated humour. Allow natural conversational pauses. Suitable for New Zealand students aged 8 to 13.",
  },
  coral: {
    id: "coral",
    label: "Coral — Friendly, clear adult voice (provisional)",
    instructions:
      "Speak warmly and clearly at an unhurried, encouraging pace without sounding childish or overly enthusiastic. Keep explanations calm and conversational.",
  },
  alloy: {
    id: "alloy",
    label: "Alloy — Neutral, balanced adult voice (provisional)",
    instructions:
      "Speak calmly and clearly with patient pacing and crisp articulation for maths and reading explanations.",
  },
});

export type OpenAiVoiceProfileKey = keyof typeof CONFIGURABLE_OPENAI_VOICE_PROFILES;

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

  private requireApiKey(): string {
    const key = process.env.OPENAI_API_KEY;
    if (!key) {
      throw new LiveVoiceDisabledError(
        "OPENAI_API_KEY is not configured for live OpenAI voice testing."
      );
    }
    return key;
  }

  async transcribe(input: {
    simulatedUtterance?: string;
    microphoneAvailable: boolean;
    audioDurationSeconds?: number;
    audioBuffer?: Buffer;
    audioFilename?: string;
    audioMimeType?: string;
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

    // If no binary audio was attached (e.g. text-to-speech audition turn), release reservation at $0.00
    if (!input.audioBuffer) {
      this.ledger.recordMeasuredCompletion({
        actorAccountId: this.cfg.actorAccountId,
        sessionId: this.cfg.sessionId,
        operation: "STT",
        modelId: PROVISIONAL_OPENAI_VOICE_PRICING.sttModel,
        audioDurationSeconds: 0,
        estimatedCostUsd: check.estimatedCostUsd,
        measuredCostUsd: 0,
      });
      const transcript = (input.simulatedUtterance ?? "").trim();
      return {
        transcript,
        confidence: transcript.length > 0 ? 0.96 : 0,
        isSimulated: false,
        providerId: `${this.providerId}:text-input`,
        durationMs: Math.max(300, transcript.split(/\s+/).filter(Boolean).length * 220),
      };
    }

    const apiKey = this.requireApiKey();
    const form = new FormData();
    const blob = new Blob([new Uint8Array(input.audioBuffer)], {
      type: input.audioMimeType ?? "audio/mpeg",
    });
    form.append("file", blob, input.audioFilename ?? "synthetic-audition.mp3");
    form.append("model", PROVISIONAL_OPENAI_VOICE_PRICING.sttModel);
    form.append("language", "en");

    const started = Date.now();
    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });

    if (!res.ok) {
      this.ledger.recordMeasuredCompletion({
        actorAccountId: this.cfg.actorAccountId,
        sessionId: this.cfg.sessionId,
        operation: "STT",
        modelId: PROVISIONAL_OPENAI_VOICE_PRICING.sttModel,
        audioDurationSeconds: 0,
        estimatedCostUsd: check.estimatedCostUsd,
        measuredCostUsd: 0,
      });
      throw new Error(`OpenAI STT request failed with status ${res.status}`);
    }

    const payload = (await res.json()) as { text?: string };
    const transcript = (payload.text ?? "").trim();
    const elapsedMs = Date.now() - started;
    const measuredUsd = estimateModularAudioCostUsd("STT", durationSec);

    this.ledger.recordMeasuredCompletion({
      actorAccountId: this.cfg.actorAccountId,
      sessionId: this.cfg.sessionId,
      operation: "STT",
      modelId: PROVISIONAL_OPENAI_VOICE_PRICING.sttModel,
      audioDurationSeconds: durationSec,
      estimatedCostUsd: check.estimatedCostUsd,
      measuredCostUsd: measuredUsd,
    });

    return {
      transcript,
      confidence: transcript.length > 0 ? 0.95 : 0,
      isSimulated: false,
      providerId: `${this.providerId}:${PROVISIONAL_OPENAI_VOICE_PRICING.sttModel}`,
      durationMs: elapsedMs,
    };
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

    const apiKey = this.requireApiKey();
    const profileKey = (
      input.voiceProfileId in CONFIGURABLE_OPENAI_VOICE_PROFILES
        ? input.voiceProfileId
        : "coral"
    ) as OpenAiVoiceProfileKey;
    const profile = CONFIGURABLE_OPENAI_VOICE_PROFILES[profileKey];

    const res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: PROVISIONAL_OPENAI_VOICE_PRICING.ttsModel,
        voice: profile.id,
        input: input.screenedText,
        instructions: profile.instructions,
        response_format: "mp3",
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      this.ledger.recordMeasuredCompletion({
        actorAccountId: this.cfg.actorAccountId,
        sessionId: this.cfg.sessionId,
        operation: "TTS",
        modelId: PROVISIONAL_OPENAI_VOICE_PRICING.ttsModel,
        audioDurationSeconds: 0,
        estimatedCostUsd: check.estimatedCostUsd,
        measuredCostUsd: 0,
      });
      if (errBody.includes("missing_scope") || errBody.includes("api.model.audio.request")) {
        throw new LiveVoiceDisabledError(
          "OPENAI_API_KEY is missing required scope 'api.model.audio.request' for OpenAI TTS/STT. Enable Audio / Model capabilities on your OpenAI key."
        );
      }
      throw new Error(`OpenAI TTS request failed with status ${res.status}`);
    }

    const audioBuf = Buffer.from(await res.arrayBuffer());
    // Estimate actual spoken duration from MP3 byte size (~16 KB/sec for OpenAI 128kbps speech MP3)
    const measuredDurationSec = Math.max(1, Number((audioBuf.length / 16000).toFixed(2)));
    const measuredUsd = estimateModularAudioCostUsd("TTS", measuredDurationSec);

    this.ledger.recordMeasuredCompletion({
      actorAccountId: this.cfg.actorAccountId,
      sessionId: this.cfg.sessionId,
      operation: "TTS",
      modelId: PROVISIONAL_OPENAI_VOICE_PRICING.ttsModel,
      audioDurationSeconds: measuredDurationSec,
      estimatedCostUsd: check.estimatedCostUsd,
      measuredCostUsd: measuredUsd,
    });

    return {
      audioScript: input.screenedText,
      estimatedDurationMs: Math.round(measuredDurationSec * 1000),
      isSimulated: false,
      providerId: `${this.providerId}:${PROVISIONAL_OPENAI_VOICE_PRICING.ttsModel}:${profile.id}`,
      screenedSafe: true,
      replayAvailable: true,
      audioBase64: audioBuf.toString("base64"),
      audioMimeType: "audio/mpeg",
    };
  }
}
