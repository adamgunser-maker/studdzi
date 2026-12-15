import { withVault1RuntimeRole } from "@/lib/vaults/db-roles";
import {
  getHintState,
  requestProgressiveHint,
  type AssistanceLevel,
  type EngagementModality,
  type ProgressiveHintResponse,
} from "@/modules/tutor/progressive-hint-engine";

/**
 * MODULE: PostgreSQL Persistent Progressive Hint Store (Phase 6C.2 — Checkpoint H)
 * ============================================================================
 * Persists per-(studentProfileId, questionId) hint scaffolding state in Vault 1
 * PostgreSQL (`ProgressiveHintState`) under Row-Level Security so progressive
 * hints survive browser refreshes, resumed conversations, server restarts, and
 * concurrent requests.
 */

export async function recordPersistentEngagement(input: {
  studentProfileId: string;
  questionId: string;
  modality: EngagementModality;
}): Promise<void> {
  await withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      await tx.progressiveHintState.upsert({
        where: {
          studentProfileId_questionId: {
            studentProfileId: input.studentProfileId,
            questionId: input.questionId,
          },
        },
        create: {
          studentProfileId: input.studentProfileId,
          questionId: input.questionId,
          hintTierDelivered: 0,
          engagementCountSinceLastHint: 1,
          totalHintsDelivered: 0,
          assistanceLevel: "NONE",
          lastEngagementModality: input.modality,
        },
        update: {
          engagementCountSinceLastHint: { increment: 1 },
          lastEngagementModality: input.modality,
        },
      });
    }
  );
}

export async function getPersistentHintSnapshot(
  studentProfileId: string,
  questionId: string
): Promise<{
  hintTierDelivered: number;
  engagementCountSinceLastHint: number;
  totalHintsDelivered: number;
  assistanceLevel: AssistanceLevel;
}> {
  const row = await withVault1RuntimeRole(
    { studentProfileId },
    async (tx) =>
      tx.progressiveHintState.findUnique({
        where: {
          studentProfileId_questionId: {
            studentProfileId,
            questionId,
          },
        },
      })
  );

  if (!row) {
    return {
      hintTierDelivered: 0,
      engagementCountSinceLastHint: 0,
      totalHintsDelivered: 0,
      assistanceLevel: "NONE",
    };
  }

  return {
    hintTierDelivered: row.hintTierDelivered,
    engagementCountSinceLastHint: row.engagementCountSinceLastHint,
    totalHintsDelivered: row.totalHintsDelivered,
    assistanceLevel: row.assistanceLevel as AssistanceLevel,
  };
}

export async function requestPersistentProgressiveHint(input: {
  studentProfileId: string;
  questionId: string;
  engagementModality?: EngagementModality;
  engagementEvidence?: string;
  accessibilityScaffolding?: boolean;
}): Promise<ProgressiveHintResponse> {
  return withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      // Load persisted row inside transaction so concurrent requests stay consistent
      const existing = await tx.progressiveHintState.findUnique({
        where: {
          studentProfileId_questionId: {
            studentProfileId: input.studentProfileId,
            questionId: input.questionId,
          },
        },
      });

      // Hydrate deterministic hint engine state from PostgreSQL row
      const mem = getHintState(input.studentProfileId, input.questionId);
      if (existing) {
        mem.hintTierDelivered = existing.hintTierDelivered as 0 | 1 | 2 | 3;
        mem.engagementCountSinceLastHint = existing.engagementCountSinceLastHint;
        mem.totalHintsDelivered = existing.totalHintsDelivered;
        mem.assistanceLevel = existing.assistanceLevel as AssistanceLevel;
      } else {
        mem.hintTierDelivered = 0;
        mem.engagementCountSinceLastHint = 0;
        mem.totalHintsDelivered = 0;
        mem.assistanceLevel = "NONE";
      }

      const response = requestProgressiveHint(input);
      const lastModality =
        input.engagementModality ?? existing?.lastEngagementModality ?? null;

      // Persist updated state back to PostgreSQL Vault 1
      await tx.progressiveHintState.upsert({
        where: {
          studentProfileId_questionId: {
            studentProfileId: input.studentProfileId,
            questionId: input.questionId,
          },
        },
        create: {
          studentProfileId: input.studentProfileId,
          questionId: input.questionId,
          hintTierDelivered: mem.hintTierDelivered,
          engagementCountSinceLastHint: mem.engagementCountSinceLastHint,
          totalHintsDelivered: mem.totalHintsDelivered,
          assistanceLevel: mem.assistanceLevel,
          lastEngagementModality: lastModality,
        },
        update: {
          hintTierDelivered: mem.hintTierDelivered,
          engagementCountSinceLastHint: mem.engagementCountSinceLastHint,
          totalHintsDelivered: mem.totalHintsDelivered,
          assistanceLevel: mem.assistanceLevel,
          lastEngagementModality: lastModality,
        },
      });

      return response;
    }
  );
}
