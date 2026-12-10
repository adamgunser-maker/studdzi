import { describe, it, expect, afterAll } from "vitest";
import { KnowledgeFindingState } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  withAuthReaderRole,
  withVault1RuntimeRole,
  withVault3IpRole,
} from "@/lib/vaults/db-roles";
import { upsertSyntheticKnowledgeFinding } from "@/modules/collective-intelligence/knowledge-registry";
import { getPersistentSpendingSummary } from "@/lib/ai/pricing-and-spending";
import { getProviderActivationState } from "@/lib/ai/provider-gate";

describe("Phase 5A — Column-Level Auth Reader Security, Vault 3 Registry & Zero-Spend Invariants (Integration)", () => {
  const testFindingKey = "FINDING-5A-INT-TEST";

  afterAll(async () => {
    await prisma.educationalKnowledgeFinding.deleteMany({
      where: { findingKey: testFindingKey },
    });
    await prisma.$disconnect();
  });

  it("enforces PostgreSQL column-level SELECT restriction on StudentProfile for studdzi_auth_reader", async () => {
    // Allowed: narrow auth projection columns ONLY
    const allowedRows = await withAuthReaderRole((tx) =>
      tx.$queryRaw<Array<{ id: string; accountId: string }>>`
        SELECT "id", "accountId", "educationalStage", "ageBand"
        FROM "StudentProfile"
        LIMIT 2
      `
    );
    expect(allowedRows.length).toBeGreaterThanOrEqual(1);

    // Denied: non-auth personal/educational profile columns MUST fail at PostgreSQL engine level
    await expect(
      withAuthReaderRole((tx) =>
        tx.$queryRaw`SELECT "learningGoals" FROM "StudentProfile" LIMIT 1`
      )
    ).rejects.toThrow(/permission denied/i);

    await expect(
      withAuthReaderRole((tx) =>
        tx.$queryRaw`SELECT "country", "curriculumFramework" FROM "StudentProfile" LIMIT 1`
      )
    ).rejects.toThrow(/permission denied/i);
  });

  it("isolates Vault 3 EducationalKnowledgeFinding from Vault 1 runtime role", async () => {
    const saved = await upsertSyntheticKnowledgeFinding({
      findingKey: testFindingKey,
      researchQuestion: "Synthetic integration check",
      learningObjective: "OBJ-FRAC-ADD-UNLIKE",
      misconceptionCategory: "added-denominators-directly",
      teachingStrategyKey: "dual-coding-visual-verbal",
      educationalContext: "Synthetic Year 7 cohort",
      outcomeDefinition: "Independent mastery",
      evidenceType: "SYNTHETIC_DESCRIPTIVE_CORRELATIONAL",
      sampleSize: 1000,
      estimatedEffect: 0.21,
      uncertaintySummary: "Synthetic test only",
      knownLimitations: ["Synthetic data only"],
      protocolVersion: "proto-5a-frac-v1.0",
      state: KnowledgeFindingState.REQUIRES_EDUCATOR_REVIEW,
      curriculumConstraints: "Common Denominator Table required",
      rollbackInfo: "Not deployed",
    });
    expect(saved.isSyntheticDataDerived).toBe(true);

    // Vault 3 role can read it
    const countV3 = await withVault3IpRole((tx) =>
      tx.educationalKnowledgeFinding.count()
    );
    expect(countV3).toBeGreaterThanOrEqual(1);

    // Vault 1 runtime role MUST be denied Vault 3 knowledge registry
    const leo = await prisma.studentProfile.findFirstOrThrow();
    await expect(
      withVault1RuntimeRole({ studentProfileId: leo.id }, (tx) =>
        tx.educationalKnowledgeFinding.count()
      )
    ).rejects.toThrow(/permission denied/i);
  });

  it("verifies zero additional Phase 5A API spend, live AI disabled, 0 real accounts, and 0 Vault 2 rows", async () => {
    const spending = await getPersistentSpendingSummary();
    const gate = getProviderActivationState();
    expect(gate.liveProviderActive).toBe(false);
    expect(spending.cumulativeSpentUsd).toBeLessThanOrEqual(0.15);
    expect(
      await prisma.account.count({ where: { isSynthetic: false } })
    ).toBe(0);
    expect(await prisma.minimisedResearchOutcome.count()).toBe(0);
  });
});
