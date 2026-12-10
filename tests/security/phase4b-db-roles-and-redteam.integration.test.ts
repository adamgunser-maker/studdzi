import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import {
  withAuditWriterRole,
  withAuthReaderRole,
  withVault3IpRole,
} from "@/lib/vaults/db-roles";
import {
  assertPhase3bLiveEvaluationAllowed,
  LiveProviderDisabledError,
} from "@/lib/ai/provider-gate";

describe("Phase 4B — PostgreSQL Least-Privilege Roles, Cross-Vault Isolation & Live AI Gate (Integration)", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("enforces studdzi_vault3_ip access to Vault 3 evaluation tables while denying Vault 1 private tables", async () => {
    const strategies = await withVault3IpRole((tx) =>
      tx.teachingStrategy.count()
    );
    expect(strategies).toBeGreaterThanOrEqual(1);

    const ledgerCount = await withVault3IpRole((tx) =>
      tx.aiSpendingLedgerEntry.count()
    );
    expect(ledgerCount).toBeGreaterThanOrEqual(0);

    // Cross-vault isolation: Vault 3 role MUST be denied Vault 1 PII tables
    await expect(
      withVault3IpRole((tx) => tx.account.count())
    ).rejects.toThrow(/permission denied/i);

    await expect(
      withVault3IpRole((tx) => tx.studentProfile.count())
    ).rejects.toThrow(/permission denied/i);

    await expect(
      withVault3IpRole((tx) => tx.learningOutcome.count())
    ).rejects.toThrow(/permission denied/i);
  });

  it("enforces studdzi_auth_reader SELECT-only on auth tables and denies Vault 3 & Vault 1 learning tables", async () => {
    const accounts = await withAuthReaderRole((tx) => tx.account.count());
    expect(accounts).toBeGreaterThanOrEqual(5);

    await expect(
      withAuthReaderRole((tx) => tx.aiSpendingLedgerEntry.count())
    ).rejects.toThrow(/permission denied/i);

    await expect(
      withAuthReaderRole((tx) => tx.studyRelay.count())
    ).rejects.toThrow(/permission denied/i);
  });

  it("enforces studdzi_audit_writer strictly INSERT-only (denies SELECT on AuditEvent and Account)", async () => {
    await expect(
      withAuditWriterRole((tx) => tx.auditEvent.count())
    ).rejects.toThrow(/permission denied/i);

    await expect(
      withAuditWriterRole((tx) => tx.account.count())
    ).rejects.toThrow(/permission denied/i);
  });

  it("blocks unauthorised live AI activation by default (Red-Team category 12)", async () => {
    await expect(
      assertPhase3bLiveEvaluationAllowed({
        providerName: "openai-responses-candidate-v1",
        fixtureId: "PHASE4B-EDU-BENCHMARK-CASE",
      })
    ).rejects.toThrow(LiveProviderDisabledError);
  });
});
