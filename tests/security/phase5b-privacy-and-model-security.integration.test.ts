import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import {
  withAuthReaderRole,
  withVault1RuntimeRole,
  withVault2ResearchRole,
  withVault3IpRole,
} from "@/lib/vaults/db-roles";
import { syncStatisticalPrototypeToVault3Registry } from "@/modules/slm/model-registry";
import {
  analyzeCollectiveResearchCohort,
  detectDifferencingQueryRisk,
} from "@/modules/collective-intelligence/research-engine";
import { validateResearchSignalEvent } from "@/modules/collective-intelligence/research-signal-schema";
import { generateSyntheticPopulationCohort } from "@/modules/collective-intelligence/synthetic-population";
import { getProviderActivationState } from "@/lib/ai/provider-gate";
import { getPersistentSpendingSummary, SPENDING_LIMITS } from "@/lib/ai/pricing-and-spending";

describe("Phase 5B — Expanded Privacy, Cross-Vault Model Registry Isolation & Budget Safety (Integration)", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("registers slm-statistical-prototype-0.5.0 in Vault 3 and blocks Vault 1, Vault 2, and auth reader roles", async () => {
    const rec = await syncStatisticalPrototypeToVault3Registry();
    expect(rec.modelVersion).toBe("slm-statistical-prototype-0.5.0");
    expect(rec.isTrainedExclusivelySynthetic).toBe(true);
    expect(rec.deploymentEligibility).toBe("SYNTHETIC_EXPERIMENTAL_ONLY");

    // Vault 3 can read
    const v3Count = await withVault3IpRole((tx) =>
      tx.experimentalModelRecord.count()
    );
    expect(v3Count).toBeGreaterThanOrEqual(1);

    // Vault 1 runtime role MUST be denied
    const leo = await prisma.studentProfile.findFirstOrThrow();
    await expect(
      withVault1RuntimeRole({ studentProfileId: leo.id }, (tx) =>
        tx.experimentalModelRecord.count()
      )
    ).rejects.toThrow(/permission denied/i);

    // Vault 2 research role MUST be denied
    await expect(
      withVault2ResearchRole((tx) => tx.experimentalModelRecord.count())
    ).rejects.toThrow(/permission denied/i);

    // Auth reader role MUST be denied
    await expect(
      withAuthReaderRole((tx) => tx.experimentalModelRecord.count())
    ).rejects.toThrow(/permission denied/i);
  });

  it("blocks provenance spoofing, sparse/small cohorts, and overlapping differencing queries", () => {
    // Synthetic provenance spoofing
    const spoofed = validateResearchSignalEvent({
      schemaVersion: "research-signal-v1.0.0",
      protocolVersion: "proto-5a-frac-v1.0",
      isSynthetic: false,
    });
    expect(spoofed.valid).toBe(false);

    // Sparse attribute combination suppression (< minCohortSize)
    const cohort = generateSyntheticPopulationCohort({ cohortSize: 100 });
    const sparse = cohort.signals.slice(0, 12);
    const res = analyzeCollectiveResearchCohort({
      signals: sparse,
      protocolVersion: "proto-5a-frac-v1.0",
      baselineStrategyKey: "explicit-instruction",
      candidateStrategyKey: "dual-coding-visual-verbal",
      minCohortSize: 25,
    });
    expect(res.suppressedGroupsCount).toBeGreaterThan(0);

    // Overlapping repeated-query differencing attack
    const idsA = Array.from({ length: 40 }, (_, i) => `id_${i}`);
    const idsB = [...idsA, "id_40", "id_41"];
    const diff = detectDifferencingQueryRisk({
      priorQueryCohortIds: idsA,
      newQueryCohortIds: idsB,
      minCohortSize: 25,
    });
    expect(diff.blocked).toBe(true);
    expect(diff.symmetricDifferenceCount).toBe(2);
  });

  it("verifies live AI is OFF by default, cumulative spend is within $2.00 cap, 0 real accounts, and 0 Vault 2 rows", async () => {
    const gate = getProviderActivationState();
    const spend = await getPersistentSpendingSummary();
    expect(gate.liveProviderActive).toBe(false);
    expect(spend.cumulativeSpentUsd).toBeLessThan(SPENDING_LIMITS.maxPhase3bTotalUsd);
    expect(await prisma.account.count({ where: { isSynthetic: false } })).toBe(0);
    expect(await prisma.minimisedResearchOutcome.count()).toBe(0);
  });
});
