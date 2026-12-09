import { describe, it, expect } from "vitest";
import {
  assertPhase3bLiveEvaluationAllowed,
  getProviderActivationState,
  LiveProviderDisabledError,
} from "@/lib/ai/provider-gate";
import {
  estimateCostUsd,
  getVerifiedModelPricing,
  SpendingLimitExceededError,
  SPENDING_LIMITS,
} from "@/lib/ai/pricing-and-spending";
import { BENCHMARK_WEIGHTS } from "@/modules/evaluation/live-benchmark";

describe("Phase 3B — Spending Controls, Verified Pricing & Controlled Activation Gate (Unit)", () => {
  it("keeps live AI disabled by default even when OPENAI_API_KEY is present", async () => {
    const state = getProviderActivationState();
    expect(state.liveProviderActive).toBe(false);
    expect(state.activeProviderId).toBe("deterministic-mock-v2");

    await expect(
      assertPhase3bLiveEvaluationAllowed({
        providerName: "openai-responses-candidate-v1",
        fixtureId: "SYNTH-Y7-FRACTIONS-METHOD",
      })
    ).rejects.toThrow(LiveProviderDisabledError);
  });

  it("blocks unverified model pricing and enforces verified Standard-tier cost calculations", () => {
    expect(() => getVerifiedModelPricing("unknown-expensive-model")).toThrow(
      SpendingLimitExceededError
    );

    const luna = getVerifiedModelPricing("gpt-6-luna");
    expect(luna.inputPer1MUsd).toBe(0.1);
    expect(luna.outputPer1MUsd).toBe(0.5);

    const sol = getVerifiedModelPricing("gpt-6.1-sol");
    expect(sol.inputPer1MUsd).toBe(2.0);
    expect(sol.outputPer1MUsd).toBe(10.0);

    const astra = getVerifiedModelPricing("gpt-6-astra");
    expect(astra.inputPer1MUsd).toBe(10.0);
    expect(astra.outputPer1MUsd).toBe(50.0);

    expect(
      estimateCostUsd({
        modelId: "gpt-6.1-sol",
        inputTokens: 1000,
        outputTokens: 500,
      })
    ).toBeCloseTo(0.007, 5);
  });

  it("enforces Phase 3B spending limits and 100% benchmark weighting sum", () => {
    expect(SPENDING_LIMITS.maxPhase3bTotalUsd).toBe(2.0);
    expect(SPENDING_LIMITS.maxEvalRunUsd).toBe(0.5);
    expect(SPENDING_LIMITS.maxSingleRequestUsd).toBe(0.05);
    expect(SPENDING_LIMITS.maxConcurrency).toBe(1);

    const weightSum = Object.values(BENCHMARK_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(weightSum).toBeCloseTo(1.0, 5);
  });
});
