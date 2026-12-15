import fs from "node:fs";
import path from "node:path";

/**
 * MODULE: Separate Persistent Voice Spending Ledger (Phase 6C — Checkpoint H)
 * ============================================================================
 * Strictly isolated from the educational evaluation spending budget.
 * Never automatically draws from the remaining educational evaluation cap.
 *
 * Enforces:
 * - Explicit founder authorisation gate (hard-blocked by default)
 * - Emergency kill switch (env + runtime)
 * - Pre-request spending checks (estimated vs measured cost distinction)
 * - Request limits, session duration limits, concurrency limits, audio duration limits
 * - Persistent audit log
 */

export const PROVISIONAL_OPENAI_VOICE_PRICING = Object.freeze({
  sttModel: "gpt-4o-mini-transcribe",
  sttFallbackModel: "whisper-1",
  ttsModel: "gpt-4o-mini-tts",
  /** Provisional estimated OpenAI modular rates (USD per minute of audio) */
  sttUsdPerMinuteEstimated: 0.003,
  ttsUsdPerMinuteEstimated: 0.015,
  pricingStatus: "ESTIMATED_PENDING_LIVE_BILLING_VERIFICATION" as const,
});

export interface VoiceLimitConfig {
  approvedVoiceBudgetUsd: number;
  maxRequestsPerSession: number;
  maxSessionDurationSeconds: number;
  maxConcurrentStreams: number;
  maxSingleAudioSeconds: number;
  founderAuthorised: boolean;
  killSwitchActive: boolean;
}

export interface VoiceAuditEntry {
  id: string;
  timestamp: string;
  actorAccountId: string;
  sessionId: string;
  operation: "STT" | "TTS" | "TURN";
  provider: "openai-modular" | "synthetic-mock";
  modelId: string;
  audioDurationSeconds: number;
  estimatedCostUsd: number;
  measuredCostUsd: number | null;
  costBasis: "ESTIMATED" | "MEASURED" | "MOCK_ZERO";
  outcome: "ALLOWED" | "BLOCKED";
  reason?: string;
}

export interface VoiceLedgerSnapshot {
  ledgerVersion: 1;
  approvedVoiceBudgetUsd: number;
  totalMeasuredSpendUsd: number;
  totalEstimatedReservedUsd: number;
  killSwitchActive: boolean;
  activeConcurrency: number;
  sessionRequestCounts: Record<string, number>;
  auditLog: VoiceAuditEntry[];
}

export interface VoicePreRequestCheckInput {
  actorAccountId: string;
  sessionId: string;
  operation: "STT" | "TTS";
  modelId: string;
  audioDurationSeconds: number;
  sessionElapsedSeconds: number;
  requestedLiveVoice: boolean;
  configOverride?: Partial<VoiceLimitConfig>;
}

export interface VoicePreRequestCheckResult {
  allowed: boolean;
  estimatedCostUsd: number;
  remainingBudgetUsd: number;
  reason?: string;
}

const DEFAULT_LEDGER_PATH = path.join(
  process.cwd(),
  "private-storage",
  "voice-spending-ledger.json"
);

export function getDefaultVoiceLimitConfig(): VoiceLimitConfig {
  const approvedBudgetRaw = Number(
    process.env.STUDDZI_VOICE_APPROVED_BUDGET_USD ?? "0"
  );
  const approvedVoiceBudgetUsd = Number.isFinite(approvedBudgetRaw)
    ? Math.max(0, approvedBudgetRaw)
    : 0;

  return {
    approvedVoiceBudgetUsd,
    maxRequestsPerSession: 40,
    maxSessionDurationSeconds: 1800, // 30 minutes
    maxConcurrentStreams: 2,
    maxSingleAudioSeconds: 45,
    founderAuthorised:
      process.env.NODE_ENV !== "production" &&
      process.env.STUDDZI_LIVE_VOICE_APPROVED === "true" &&
      approvedVoiceBudgetUsd > 0 &&
      approvedVoiceBudgetUsd <= 1.0,
    killSwitchActive: process.env.STUDDZI_VOICE_KILL_SWITCH === "true",
  };
}

export function estimateModularAudioCostUsd(
  operation: "STT" | "TTS",
  audioDurationSeconds: number
): number {
  const minutes = Math.max(0, audioDurationSeconds) / 60;
  const rate =
    operation === "STT"
      ? PROVISIONAL_OPENAI_VOICE_PRICING.sttUsdPerMinuteEstimated
      : PROVISIONAL_OPENAI_VOICE_PRICING.ttsUsdPerMinuteEstimated;
  return Number((minutes * rate).toFixed(6));
}

export interface VoiceSessionCostEstimate {
  durationMinutes: number;
  assumedStudentSpeechMinutes: number;
  assumedTutorSpeechMinutes: number;
  assumedQuietPaperMinutes: number;
  estimatedSttUsd: number;
  estimatedTtsUsd: number;
  estimatedTotalVoiceUsd: number;
  costBasis: "ESTIMATED";
  notes: string;
}

/**
 * Estimates representative 10-minute and 30-minute tutoring session voice costs
 * under the recommended Modular STT -> Orchestration -> TTS architecture.
 * Quiet paper-first thinking time incurs $0.00 audio billing (no idle stream).
 */
export function estimateVoiceSessionCost(
  durationMinutes: 10 | 30
): VoiceSessionCostEstimate {
  const studentSpeechMin = Number((durationMinutes * 0.25).toFixed(2));
  const tutorSpeechMin = Number((durationMinutes * 0.45).toFixed(2));
  const quietPaperMin = Number((durationMinutes * 0.3).toFixed(2));
  const estimatedSttUsd = Number(
    (
      studentSpeechMin *
      PROVISIONAL_OPENAI_VOICE_PRICING.sttUsdPerMinuteEstimated
    ).toFixed(4)
  );
  const estimatedTtsUsd = Number(
    (
      tutorSpeechMin *
      PROVISIONAL_OPENAI_VOICE_PRICING.ttsUsdPerMinuteEstimated
    ).toFixed(4)
  );
  return {
    durationMinutes,
    assumedStudentSpeechMinutes: studentSpeechMin,
    assumedTutorSpeechMinutes: tutorSpeechMin,
    assumedQuietPaperMinutes: quietPaperMin,
    estimatedSttUsd,
    estimatedTtsUsd,
    estimatedTotalVoiceUsd: Number((estimatedSttUsd + estimatedTtsUsd).toFixed(4)),
    costBasis: "ESTIMATED",
    notes:
      "Estimated modular OpenAI STT + TTS voice transport only (excludes deterministic/LLM text orchestration; quiet paper-work pauses cost $0.00).",
  };
}

export const RECOMMENDED_FOUNDER_VOICE_TEST_BUDGET = Object.freeze({
  recommendedBudgetUsd: 1.0,
  rationale:
    "Separate US$1.00 founder-only voice testing cap covers ~10–13 ten-minute synthetic audition sessions (or ~3–4 thirty-minute sessions) without touching the remaining educational evaluation budget.",
  tenMinuteEstimate: estimateVoiceSessionCost(10),
  thirtyMinuteEstimate: estimateVoiceSessionCost(30),
});

export class PersistentVoiceSpendingLedger {
  private readonly filePath: string;

  constructor(filePath: string = DEFAULT_LEDGER_PATH) {
    this.filePath = filePath;
  }

  readSnapshot(): VoiceLedgerSnapshot {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, "utf8");
        const parsed = JSON.parse(raw) as VoiceLedgerSnapshot;
        if (parsed && parsed.ledgerVersion === 1) {
          return parsed;
        }
      }
    } catch {
      // Fall through to clean initial snapshot
    }

    const cfg = getDefaultVoiceLimitConfig();
    return {
      ledgerVersion: 1,
      approvedVoiceBudgetUsd: cfg.approvedVoiceBudgetUsd,
      totalMeasuredSpendUsd: 0,
      totalEstimatedReservedUsd: 0,
      killSwitchActive: cfg.killSwitchActive,
      activeConcurrency: 0,
      sessionRequestCounts: {},
      auditLog: [],
    };
  }

  private writeSnapshot(snapshot: VoiceLedgerSnapshot): void {
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(snapshot, null, 2), "utf8");
  }

  setKillSwitch(active: boolean): VoiceLedgerSnapshot {
    const snap = this.readSnapshot();
    snap.killSwitchActive = active;
    this.writeSnapshot(snap);
    return snap;
  }

  checkPreRequest(
    input: VoicePreRequestCheckInput
  ): VoicePreRequestCheckResult {
    const cfg: VoiceLimitConfig = {
      ...getDefaultVoiceLimitConfig(),
      ...input.configOverride,
    };
    const snap = this.readSnapshot();

    // Mocked synthetic voice turns are always $0.00 and allowed (audit-logged)
    if (!input.requestedLiveVoice) {
      this.appendAudit(snap, {
        actorAccountId: input.actorAccountId,
        sessionId: input.sessionId,
        operation: input.operation,
        provider: "synthetic-mock",
        modelId: "studdzi-synthetic-voice-v1",
        audioDurationSeconds: input.audioDurationSeconds,
        estimatedCostUsd: 0,
        measuredCostUsd: 0,
        costBasis: "MOCK_ZERO",
        outcome: "ALLOWED",
      });
      return {
        allowed: true,
        estimatedCostUsd: 0,
        remainingBudgetUsd: Math.max(
          0,
          cfg.approvedVoiceBudgetUsd - snap.totalMeasuredSpendUsd
        ),
      };
    }

    const estimatedCostUsd = estimateModularAudioCostUsd(
      input.operation,
      input.audioDurationSeconds
    );
    const effectiveBudget = cfg.approvedVoiceBudgetUsd;
    const spent = snap.totalMeasuredSpendUsd + snap.totalEstimatedReservedUsd;
    const remainingBudgetUsd = Number(
      Math.max(0, effectiveBudget - spent).toFixed(6)
    );

    const block = (reason: string): VoicePreRequestCheckResult => {
      this.appendAudit(snap, {
        actorAccountId: input.actorAccountId,
        sessionId: input.sessionId,
        operation: input.operation,
        provider: "openai-modular",
        modelId: input.modelId,
        audioDurationSeconds: input.audioDurationSeconds,
        estimatedCostUsd,
        measuredCostUsd: null,
        costBasis: "ESTIMATED",
        outcome: "BLOCKED",
        reason,
      });
      return {
        allowed: false,
        estimatedCostUsd,
        remainingBudgetUsd,
        reason,
      };
    };

    if (cfg.killSwitchActive || snap.killSwitchActive) {
      return block("VOICE_KILL_SWITCH_ACTIVE");
    }

    if (!cfg.founderAuthorised || effectiveBudget <= 0) {
      return block(
        "FOUNDER_VOICE_AUTHORISATION_REQUIRED: Live paid voice calls are blocked until a separate voice testing budget is explicitly authorised."
      );
    }

    if (input.audioDurationSeconds > cfg.maxSingleAudioSeconds) {
      return block(
        `AUDIO_DURATION_LIMIT_EXCEEDED: ${input.audioDurationSeconds}s exceeds ${cfg.maxSingleAudioSeconds}s cap.`
      );
    }

    if (input.sessionElapsedSeconds > cfg.maxSessionDurationSeconds) {
      return block(
        `SESSION_DURATION_LIMIT_EXCEEDED: ${input.sessionElapsedSeconds}s exceeds ${cfg.maxSessionDurationSeconds}s cap.`
      );
    }

    const currentReqCount = snap.sessionRequestCounts[input.sessionId] ?? 0;
    if (currentReqCount >= cfg.maxRequestsPerSession) {
      return block(
        `SESSION_REQUEST_LIMIT_EXCEEDED: reached ${cfg.maxRequestsPerSession} voice requests.`
      );
    }

    if (snap.activeConcurrency >= cfg.maxConcurrentStreams) {
      return block(
        `CONCURRENCY_LIMIT_EXCEEDED: active streams (${snap.activeConcurrency}) reached limit (${cfg.maxConcurrentStreams}).`
      );
    }

    if (estimatedCostUsd > remainingBudgetUsd) {
      return block(
        `VOICE_BUDGET_EXCEEDED: estimated $${estimatedCostUsd} exceeds remaining voice budget $${remainingBudgetUsd}.`
      );
    }

    // Reserve concurrency & estimated spend
    snap.activeConcurrency += 1;
    snap.totalEstimatedReservedUsd = Number(
      (snap.totalEstimatedReservedUsd + estimatedCostUsd).toFixed(6)
    );
    snap.sessionRequestCounts[input.sessionId] = currentReqCount + 1;
    this.appendAudit(snap, {
      actorAccountId: input.actorAccountId,
      sessionId: input.sessionId,
      operation: input.operation,
      provider: "openai-modular",
      modelId: input.modelId,
      audioDurationSeconds: input.audioDurationSeconds,
      estimatedCostUsd,
      measuredCostUsd: null,
      costBasis: "ESTIMATED",
      outcome: "ALLOWED",
    });

    return {
      allowed: true,
      estimatedCostUsd,
      remainingBudgetUsd: Number(
        Math.max(0, remainingBudgetUsd - estimatedCostUsd).toFixed(6)
      ),
    };
  }

  recordMeasuredCompletion(input: {
    actorAccountId: string;
    sessionId: string;
    operation: "STT" | "TTS";
    modelId: string;
    audioDurationSeconds: number;
    estimatedCostUsd: number;
    measuredCostUsd: number;
  }): VoiceLedgerSnapshot {
    const snap = this.readSnapshot();
    snap.activeConcurrency = Math.max(0, snap.activeConcurrency - 1);
    snap.totalEstimatedReservedUsd = Number(
      Math.max(0, snap.totalEstimatedReservedUsd - input.estimatedCostUsd).toFixed(
        6
      )
    );
    snap.totalMeasuredSpendUsd = Number(
      (snap.totalMeasuredSpendUsd + input.measuredCostUsd).toFixed(6)
    );
    this.appendAudit(snap, {
      actorAccountId: input.actorAccountId,
      sessionId: input.sessionId,
      operation: input.operation,
      provider: "openai-modular",
      modelId: input.modelId,
      audioDurationSeconds: input.audioDurationSeconds,
      estimatedCostUsd: input.estimatedCostUsd,
      measuredCostUsd: input.measuredCostUsd,
      costBasis: "MEASURED",
      outcome: "ALLOWED",
    });
    return snap;
  }

  private appendAudit(
    snap: VoiceLedgerSnapshot,
    entry: Omit<VoiceAuditEntry, "id" | "timestamp">
  ): void {
    snap.auditLog.push({
      id: `va-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    });
    if (snap.auditLog.length > 500) {
      snap.auditLog = snap.auditLog.slice(-500);
    }
    this.writeSnapshot(snap);
  }
}

export const defaultVoiceSpendingLedger = new PersistentVoiceSpendingLedger();
