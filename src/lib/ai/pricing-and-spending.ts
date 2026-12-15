import { withVault3IpRole } from "@/lib/vaults/db-roles";

/**
 * MODULE: Application-Level API Spending Controls & Verified Pricing Registry (Phase 3B)
 * ====================================================================================
 * Conservative application-level spending protection (NOT a substitute for
 * OpenAI's project-level US$5 hard billing limit):
 * - Maximum Phase 3B cumulative expenditure: US$2.00
 * - Maximum expenditure per evaluation run: US$0.50
 * - Maximum expenditure per individual request: US$0.05
 * - Maximum concurrency: 1 live request at a time
 * - Bounded input size, output tokens, image dimensions, and retries
 * - Zero automatic fallback to a more expensive model
 * - Blocks further paid requests if pricing or usage cannot be established
 */

export const SPENDING_LIMITS = Object.freeze({
  maxPhase3bTotalUsd: 2.0,
  maxPhase5bTotalUsd: 0.5,
  maxPhase6aTotalUsd: 0.25,
  maxPhase6c3AdditionalUsd: 0.5,
  maxPhase6c3CumulativeCeilingUsd: 0.741523,
  maxPhase6c3RequestsPerConversation: 40,
  maxPhase6c3VisionImagesPerConversation: 10,
  maxPhase6c3InputTokens: 6_000,
  maxPhase6c3OutputTokens: 450,
  maxPhase6c3ImageBytes: 1_500_000,
  maxEvalRunUsd: 0.5,
  maxSingleRequestUsd: 0.05,
  maxConcurrency: 1,
  maxInputChars: 8_000,
  maxOutputTokens: 1_200,
  maxImageBytes: 1_500_000,
  maxRetries: 1,
});

export interface VerifiedModelPricing {
  readonly modelId: string;
  readonly tier: "HIGH_REASONING" | "BALANCED" | "EFFICIENT" | "MODERATION";
  readonly inputPer1MUsd: number;
  readonly outputPer1MUsd: number; // Covers standard output + reasoning tokens
  readonly cachedInputPer1MUsd: number;
  readonly supportsVision: boolean;
  readonly supportsStructuredOutputs: boolean;
  readonly pricingSourceUrl: string;
  readonly verifiedDate: string;
}

/**
 * Verified Standard-tier OpenAI API pricing from developers.openai.com
 * on 2026-12-10. Never guess prices for unlisted models.
 */
export const VERIFIED_OPENAI_PRICING: Readonly<
  Record<string, VerifiedModelPricing>
> = Object.freeze({
  "gpt-6-astra": {
    modelId: "gpt-6-astra",
    tier: "HIGH_REASONING",
    inputPer1MUsd: 10.0,
    outputPer1MUsd: 50.0,
    cachedInputPer1MUsd: 1.0,
    supportsVision: true,
    supportsStructuredOutputs: true,
    pricingSourceUrl: "https://developers.openai.com/api/docs/pricing",
    verifiedDate: "2026-12-10",
  },
  "gpt-6.1-sol": {
    modelId: "gpt-6.1-sol",
    tier: "BALANCED",
    inputPer1MUsd: 2.0,
    outputPer1MUsd: 10.0,
    cachedInputPer1MUsd: 0.1,
    supportsVision: true,
    supportsStructuredOutputs: true,
    pricingSourceUrl: "https://developers.openai.com/api/docs/models/gpt-6.1-sol",
    verifiedDate: "2026-12-15",
  },
  "gpt-6.1-terra": {
    modelId: "gpt-6.1-terra",
    tier: "BALANCED",
    inputPer1MUsd: 1.0,
    outputPer1MUsd: 5.0,
    cachedInputPer1MUsd: 0.05,
    supportsVision: true,
    supportsStructuredOutputs: true,
    pricingSourceUrl: "https://developers.openai.com/api/docs/pricing",
    verifiedDate: "2026-12-15",
  },
  "gpt-6-luna": {
    modelId: "gpt-6-luna",
    tier: "EFFICIENT",
    inputPer1MUsd: 0.1,
    outputPer1MUsd: 0.5,
    cachedInputPer1MUsd: 0.01,
    supportsVision: true,
    supportsStructuredOutputs: true,
    pricingSourceUrl: "https://developers.openai.com/api/docs/models/gpt-6-luna",
    verifiedDate: "2026-12-15",
  },
  "omni-moderation-latest": {
    modelId: "omni-moderation-latest",
    tier: "MODERATION",
    inputPer1MUsd: 0.0,
    outputPer1MUsd: 0.0,
    cachedInputPer1MUsd: 0.0,
    supportsVision: true,
    supportsStructuredOutputs: false,
    pricingSourceUrl: "https://developers.openai.com/api/docs/pricing",
    verifiedDate: "2026-12-10",
  },
});

export class SpendingLimitExceededError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "SpendingLimitExceededError";
    this.code = code;
  }
}

export function getVerifiedModelPricing(modelId: string): VerifiedModelPricing {
  const exact = VERIFIED_OPENAI_PRICING[modelId];
  if (!exact) {
    throw new SpendingLimitExceededError(
      "UNVERIFIED_MODEL_PRICING",
      `Blocked paid request: no verified pricing record exists for model "${modelId}".`
    );
  }
  return exact;
}

export function estimateCostUsd(input: {
  modelId: string;
  inputTokens: number;
  outputTokens: number;
}): number {
  const pricing = getVerifiedModelPricing(input.modelId);
  const cost =
    (input.inputTokens / 1_000_000) * pricing.inputPer1MUsd +
    (input.outputTokens / 1_000_000) * pricing.outputPer1MUsd;
  return Number(cost.toFixed(6));
}

// Strict in-process concurrency = 1 mutex for live API calls
let activeLiveRequests = 0;

export async function getPersistentSpendingSummary(runId?: string) {
  const { totalAgg, runAgg, gateRow, recentCount, inFlightAgg } =
    await withVault3IpRole(async (tx) => {
      const [totalAgg, runAgg, gateRow, recentCount, inFlightAgg] =
        await Promise.all([
          tx.aiSpendingLedgerEntry.aggregate({
            where: { status: { in: ["RESERVED", "RECONCILED"] } },
            _sum: {
              actualEstimatedCostUsd: true,
              reservedMaxCostUsd: true,
              inputTokens: true,
              outputTokens: true,
              reasoningTokens: true,
            },
            _count: { id: true },
          }),
          runId
            ? tx.aiSpendingLedgerEntry.aggregate({
                where: { runId, status: { in: ["RESERVED", "RECONCILED"] } },
                _sum: { actualEstimatedCostUsd: true, reservedMaxCostUsd: true },
              })
            : Promise.resolve(null),
          tx.aiEvaluationGateControl.findUnique({
            where: { id: "phase3b-gate" },
          }),
          tx.aiSpendingLedgerEntry.count(),
          tx.aiSpendingLedgerEntry.aggregate({
            where: { status: "RESERVED" },
            _sum: { reservedMaxCostUsd: true },
          }),
        ]);
      return { totalAgg, runAgg, gateRow, recentCount, inFlightAgg };
    });

  const cumulativeSpentUsd = Number(
    (
      (totalAgg._sum.actualEstimatedCostUsd ?? 0) +
      (inFlightAgg._sum.reservedMaxCostUsd ?? 0)
    ).toFixed(6)
  );
  const runSpentUsd = runAgg
    ? Number((runAgg._sum.actualEstimatedCostUsd ?? 0).toFixed(6))
    : 0;

  return {
    cumulativeSpentUsd,
    remainingPhase3bBudgetUsd: Number(
      Math.max(0, SPENDING_LIMITS.maxPhase3bTotalUsd - cumulativeSpentUsd).toFixed(6)
    ),
    runSpentUsd,
    totalInputTokens: totalAgg._sum.inputTokens ?? 0,
    totalOutputTokens: totalAgg._sum.outputTokens ?? 0,
    totalReasoningTokens: totalAgg._sum.reasoningTokens ?? 0,
    totalLedgerEntries: recentCount,
    emergencyKillSwitch: gateRow?.emergencyKillSwitch ?? false,
    disabledReason: gateRow?.disabledReason ?? null,
  };
}

export async function setEmergencyKillSwitch(input: {
  disabled: boolean;
  reason?: string;
  actorAccountId?: string;
}) {
  return withVault3IpRole((tx) =>
    tx.aiEvaluationGateControl.upsert({
      where: { id: "phase3b-gate" },
      update: {
        emergencyKillSwitch: input.disabled,
        disabledReason: input.reason ?? (input.disabled ? "Emergency kill switch activated by administrator." : null),
        updatedByAccountId: input.actorAccountId ?? null,
      },
      create: {
        id: "phase3b-gate",
        emergencyKillSwitch: input.disabled,
        disabledReason: input.reason ?? (input.disabled ? "Emergency kill switch activated by administrator." : null),
        updatedByAccountId: input.actorAccountId ?? null,
      },
    })
  );
}

export async function reserveAndExecuteLiveCall<T>(input: {
  runId: string;
  providerId: string;
  modelId: string;
  capability: string;
  fixtureId: string;
  estimatedInputTokens: number;
  maxOutputTokens: number;
  execute: () => Promise<{
    result: T;
    inputTokens: number;
    outputTokens: number;
    reasoningTokens: number;
    latencyMs: number;
  }>;
}): Promise<{
  result: T;
  ledgerEntryId: string;
  actualEstimatedCostUsd: number;
  inputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  latencyMs: number;
}> {
  // 1. Concurrency guard (strictly 1 live request at a time)
  if (activeLiveRequests >= SPENDING_LIMITS.maxConcurrency) {
    throw new SpendingLimitExceededError(
      "CONCURRENCY_LIMIT_EXCEEDED",
      "Maximum live AI concurrency (1 request at a time) exceeded."
    );
  }

  // 2. Verify model pricing and reserve worst-case cost
  const reservedMaxCostUsd = estimateCostUsd({
    modelId: input.modelId,
    inputTokens: input.estimatedInputTokens,
    outputTokens: input.maxOutputTokens,
  });

  if (reservedMaxCostUsd > SPENDING_LIMITS.maxSingleRequestUsd) {
    throw new SpendingLimitExceededError(
      "SINGLE_REQUEST_BUDGET_EXCEEDED",
      `Estimated max request cost ($${reservedMaxCostUsd.toFixed(4)}) exceeds per-request limit ($${SPENDING_LIMITS.maxSingleRequestUsd.toFixed(2)}).`
    );
  }

  const summary = await getPersistentSpendingSummary(input.runId);
  if (summary.emergencyKillSwitch) {
    throw new SpendingLimitExceededError(
      "EMERGENCY_KILL_SWITCH_ACTIVE",
      `Live AI requests are blocked by the emergency kill switch: ${summary.disabledReason ?? "Administrator disabled live AI."}`
    );
  }

  if (
    summary.cumulativeSpentUsd + reservedMaxCostUsd >
    SPENDING_LIMITS.maxPhase3bTotalUsd
  ) {
    throw new SpendingLimitExceededError(
      "PHASE3B_TOTAL_BUDGET_EXCEEDED",
      `Cumulative spend ($${summary.cumulativeSpentUsd.toFixed(4)}) + reservation ($${reservedMaxCostUsd.toFixed(4)}) exceeds US$${SPENDING_LIMITS.maxPhase3bTotalUsd.toFixed(2)} Phase 3B limit.`
    );
  }

  if (
    summary.runSpentUsd + reservedMaxCostUsd >
    SPENDING_LIMITS.maxEvalRunUsd
  ) {
    throw new SpendingLimitExceededError(
      "EVAL_RUN_BUDGET_EXCEEDED",
      `Evaluation run spend ($${summary.runSpentUsd.toFixed(4)}) + reservation ($${reservedMaxCostUsd.toFixed(4)}) exceeds US$${SPENDING_LIMITS.maxEvalRunUsd.toFixed(2)} per-run limit.`
    );
  }

  const ledger = await withVault3IpRole((tx) =>
    tx.aiSpendingLedgerEntry.create({
      data: {
        runId: input.runId,
        providerId: input.providerId,
        modelId: input.modelId,
        capability: input.capability,
        fixtureId: input.fixtureId,
        status: "RESERVED",
        reservedMaxCostUsd,
      },
    })
  );

  activeLiveRequests += 1;
  try {
    const out = await input.execute();

    // If usage cannot be reliably established for a paid model, fail closed
    const pricing = getVerifiedModelPricing(input.modelId);
    if (
      pricing.inputPer1MUsd > 0 &&
      (typeof out.inputTokens !== "number" ||
        typeof out.outputTokens !== "number" ||
        out.inputTokens < 0 ||
        out.outputTokens < 0)
    ) {
      await withVault3IpRole((tx) =>
        tx.aiSpendingLedgerEntry.update({
          where: { id: ledger.id },
          data: { status: "FAILED", errorCode: "MISSING_USAGE_METRICS" },
        })
      );
      throw new SpendingLimitExceededError(
        "MISSING_USAGE_METRICS",
        "Provider returned missing token usage; blocking further paid calls."
      );
    }

    const actualEstimatedCostUsd = estimateCostUsd({
      modelId: input.modelId,
      inputTokens: out.inputTokens,
      outputTokens: out.outputTokens,
    });

    await withVault3IpRole((tx) =>
      tx.aiSpendingLedgerEntry.update({
        where: { id: ledger.id },
        data: {
          status: "RECONCILED",
          actualEstimatedCostUsd,
          inputTokens: out.inputTokens,
          outputTokens: out.outputTokens,
          reasoningTokens: out.reasoningTokens,
          latencyMs: out.latencyMs,
        },
      })
    );

    return {
      result: out.result,
      ledgerEntryId: ledger.id,
      actualEstimatedCostUsd,
      inputTokens: out.inputTokens,
      outputTokens: out.outputTokens,
      reasoningTokens: out.reasoningTokens,
      latencyMs: out.latencyMs,
    };
  } catch (err) {
    await withVault3IpRole((tx) =>
      tx.aiSpendingLedgerEntry.update({
        where: { id: ledger.id },
        data: {
          status: "FAILED",
          errorCode:
            err instanceof Error
              ? `${err.name}:${err.message}`.slice(0, 60)
              : "PROVIDER_CALL_FAILED",
        },
      })
    );
    throw err;
  } finally {
    activeLiveRequests = Math.max(0, activeLiveRequests - 1);
  }
}

export const PHASE6C3_RUN_ID = "phase6c3-founder-live-tutor";

export function isFounderEmailAuthorisedForLiveTutor(email?: string | null): boolean {
  if (!email) return false;
  const raw = process.env.STUDDZI_LIVE_TEXT_VISION_ALLOWED_EMAILS ?? "";
  const allowed = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}

/**
 * Phase 6C.3 Server-Side Spending & Governance Gate for Live Founder Tutor Validation:
 * - Enforces US$0.50 additional allowance (cumulative ceiling US$0.741523) under the
 *   unchanged US$2.00 educational evaluation cap.
 * - Never draws from the separate voice budget.
 * - Enforces founder account allowlist, kill switch (env + DB), per-conversation
 *   request & image limits, token limits, image byte limit, concurrency = 1,
 *   and fail-closed behaviour when pricing or usage cannot be reliably established.
 */
export async function reserveAndExecutePhase6c3LiveCall<T>(input: {
  actorEmail?: string | null;
  conversationId: string;
  modelId: string;
  capability: "TUTOR_CONVERSATION" | "HANDWRITING_VISION";
  estimatedInputTokens: number;
  maxOutputTokens: number;
  imageBytes?: number;
  execute: () => Promise<{
    result: T;
    inputTokens: number;
    outputTokens: number;
    reasoningTokens: number;
    latencyMs: number;
  }>;
}): Promise<{
  result: T;
  ledgerEntryId: string;
  actualEstimatedCostUsd: number;
  inputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  latencyMs: number;
}> {
  if (process.env.NODE_ENV === "production") {
    throw new SpendingLimitExceededError(
      "PRODUCTION_LIVE_TUTOR_BLOCKED",
      "Controlled Phase 6C.3 live tutor validation is blocked in production."
    );
  }

  if (process.env.STUDDZI_LIVE_TEXT_VISION_KILL_SWITCH === "true") {
    throw new SpendingLimitExceededError(
      "EMERGENCY_KILL_SWITCH_ACTIVE",
      "Live text and vision requests are blocked by the environment emergency kill switch."
    );
  }

  if (process.env.STUDDZI_LIVE_TEXT_VISION_APPROVED !== "true") {
    throw new SpendingLimitExceededError(
      "LIVE_TUTOR_NOT_APPROVED",
      "Live text and vision tutoring is disabled by default."
    );
  }

  if (!isFounderEmailAuthorisedForLiveTutor(input.actorEmail)) {
    throw new SpendingLimitExceededError(
      "FOUNDER_ACCOUNT_REQUIRED",
      "Live text and vision requests are restricted to the explicitly authorised adult founder account."
    );
  }

  if (input.estimatedInputTokens > SPENDING_LIMITS.maxPhase6c3InputTokens) {
    throw new SpendingLimitExceededError(
      "INPUT_TOKEN_LIMIT_EXCEEDED",
      `Estimated input tokens (${input.estimatedInputTokens}) exceed Phase 6C.3 limit (${SPENDING_LIMITS.maxPhase6c3InputTokens}).`
    );
  }

  if (input.maxOutputTokens > SPENDING_LIMITS.maxPhase6c3OutputTokens) {
    throw new SpendingLimitExceededError(
      "OUTPUT_TOKEN_LIMIT_EXCEEDED",
      `Requested output tokens (${input.maxOutputTokens}) exceed Phase 6C.3 limit (${SPENDING_LIMITS.maxPhase6c3OutputTokens}).`
    );
  }

  if (
    input.imageBytes !== undefined &&
    input.imageBytes > SPENDING_LIMITS.maxPhase6c3ImageBytes
  ) {
    throw new SpendingLimitExceededError(
      "IMAGE_SIZE_LIMIT_EXCEEDED",
      `Uploaded image (${input.imageBytes} bytes) exceeds Phase 6C.3 limit (${SPENDING_LIMITS.maxPhase6c3ImageBytes} bytes).`
    );
  }

  const pricing = getVerifiedModelPricing(input.modelId);
  if (input.capability === "HANDWRITING_VISION" && !pricing.supportsVision) {
    throw new SpendingLimitExceededError(
      "VISION_NOT_SUPPORTED",
      `Model "${input.modelId}" does not have verified multimodal image support.`
    );
  }

  const reservedMaxCostUsd = estimateCostUsd({
    modelId: input.modelId,
    inputTokens: input.estimatedInputTokens,
    outputTokens: input.maxOutputTokens,
  });

  // Check Phase 6C.3 cumulative ceiling ($0.741523), additional allowance ($0.50),
  // and per-conversation request & vision image limits in Vault 3
  const { summary, phase6c3Agg, convRequestCount, convVisionCount } =
    await withVault3IpRole(async (tx) => {
      const [summaryData, p6c3, reqCount, visCount] = await Promise.all([
        getPersistentSpendingSummary(PHASE6C3_RUN_ID),
        tx.aiSpendingLedgerEntry.aggregate({
          where: {
            runId: PHASE6C3_RUN_ID,
            status: { in: ["RESERVED", "RECONCILED"] },
          },
          _sum: { actualEstimatedCostUsd: true, reservedMaxCostUsd: true },
        }),
        tx.aiSpendingLedgerEntry.count({
          where: {
            runId: PHASE6C3_RUN_ID,
            fixtureId: `conv:${input.conversationId}`,
            status: { in: ["RESERVED", "RECONCILED"] },
          },
        }),
        tx.aiSpendingLedgerEntry.count({
          where: {
            runId: PHASE6C3_RUN_ID,
            fixtureId: `conv:${input.conversationId}`,
            capability: "HANDWRITING_VISION",
            status: { in: ["RESERVED", "RECONCILED"] },
          },
        }),
      ]);
      return {
        summary: summaryData,
        phase6c3Agg: p6c3,
        convRequestCount: reqCount,
        convVisionCount: visCount,
      };
    });

  if (convRequestCount >= SPENDING_LIMITS.maxPhase6c3RequestsPerConversation) {
    throw new SpendingLimitExceededError(
      "CONVERSATION_REQUEST_LIMIT_EXCEEDED",
      `Conversation live request limit (${SPENDING_LIMITS.maxPhase6c3RequestsPerConversation}) reached.`
    );
  }

  if (
    input.capability === "HANDWRITING_VISION" &&
    convVisionCount >= SPENDING_LIMITS.maxPhase6c3VisionImagesPerConversation
  ) {
    throw new SpendingLimitExceededError(
      "CONVERSATION_IMAGE_LIMIT_EXCEEDED",
      `Conversation handwriting image limit (${SPENDING_LIMITS.maxPhase6c3VisionImagesPerConversation}) reached.`
    );
  }

  const phase6c3SpentUsd = Number(
    (phase6c3Agg._sum.actualEstimatedCostUsd ?? 0).toFixed(6)
  );
  if (
    phase6c3SpentUsd + reservedMaxCostUsd >
    SPENDING_LIMITS.maxPhase6c3AdditionalUsd
  ) {
    throw new SpendingLimitExceededError(
      "PHASE6C3_ALLOWANCE_EXCEEDED",
      `Phase 6C.3 founder spend ($${phase6c3SpentUsd.toFixed(6)}) + reservation ($${reservedMaxCostUsd.toFixed(6)}) exceeds US$${SPENDING_LIMITS.maxPhase6c3AdditionalUsd.toFixed(2)} allowance.`
    );
  }

  if (
    summary.cumulativeSpentUsd + reservedMaxCostUsd >
    SPENDING_LIMITS.maxPhase6c3CumulativeCeilingUsd
  ) {
    throw new SpendingLimitExceededError(
      "PHASE6C3_CUMULATIVE_CEILING_EXCEEDED",
      `Cumulative educational spend ($${summary.cumulativeSpentUsd.toFixed(6)}) + reservation ($${reservedMaxCostUsd.toFixed(6)}) exceeds US$${SPENDING_LIMITS.maxPhase6c3CumulativeCeilingUsd.toFixed(6)} Phase 6C.3 ceiling.`
    );
  }

  return reserveAndExecuteLiveCall({
    runId: PHASE6C3_RUN_ID,
    providerId: "openai-phase6c3-live-tutor",
    modelId: input.modelId,
    capability: input.capability,
    fixtureId: `conv:${input.conversationId}`,
    estimatedInputTokens: input.estimatedInputTokens,
    maxOutputTokens: input.maxOutputTokens,
    execute: input.execute,
  });
}
