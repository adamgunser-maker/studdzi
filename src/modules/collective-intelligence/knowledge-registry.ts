import { KnowledgeFindingState } from "@prisma/client";
import { withVault3IpRole } from "@/lib/vaults/db-roles";
import { AuthorizationError } from "@/lib/auth/types";

/**
 * MODULE: Vault 3 Proprietary Educational Knowledge Registry (Phase 5A)
 * =====================================================================
 * Stores versioned educational findings inside Vault 3 (`studdzi_vault3_ip`).
 *
 * Non-Negotiable Governance Rules:
 * - Explicit 8-state lifecycle: HYPOTHESIS -> EXPLORATORY_FINDING ->
 *   REQUIRES_REPLICATION -> REQUIRES_EDUCATOR_REVIEW ->
 *   APPROVED_FOR_CONTROLLED_EVALUATION -> APPROVED_FOR_DEPLOYMENT (or REJECTED / RETIRED).
 * - Synthetic findings (`isSyntheticDataDerived: true`) can NEVER transition to
 *   `APPROVED_FOR_DEPLOYMENT`.
 * - Approval bypass (jumping straight to deployment without review) is blocked.
 */

export const ALLOWED_FINDING_TRANSITIONS: Record<
  KnowledgeFindingState,
  KnowledgeFindingState[]
> = {
  HYPOTHESIS: ["EXPLORATORY_FINDING", "REJECTED", "RETIRED"],
  EXPLORATORY_FINDING: ["REQUIRES_REPLICATION", "REJECTED", "RETIRED"],
  REQUIRES_REPLICATION: ["REQUIRES_EDUCATOR_REVIEW", "REJECTED", "RETIRED"],
  REQUIRES_EDUCATOR_REVIEW: [
    "APPROVED_FOR_CONTROLLED_EVALUATION",
    "REJECTED",
    "RETIRED",
  ],
  APPROVED_FOR_CONTROLLED_EVALUATION: [
    "APPROVED_FOR_DEPLOYMENT",
    "REJECTED",
    "RETIRED",
  ],
  APPROVED_FOR_DEPLOYMENT: ["RETIRED"],
  REJECTED: ["RETIRED"],
  RETIRED: [],
};

export function assertFindingTransitionAllowed(input: {
  currentState: KnowledgeFindingState;
  nextState: KnowledgeFindingState;
  isSyntheticDataDerived: boolean;
  educatorApproved?: boolean;
}): void {
  if (
    input.isSyntheticDataDerived &&
    input.nextState === KnowledgeFindingState.APPROVED_FOR_DEPLOYMENT
  ) {
    throw new AuthorizationError(
      "Governance block: synthetic-data-derived findings can NEVER qualify for APPROVED_FOR_DEPLOYMENT.",
      403,
      "SYNTHETIC_DEPLOYMENT_BLOCKED"
    );
  }

  const allowed = ALLOWED_FINDING_TRANSITIONS[input.currentState] ?? [];
  if (!allowed.includes(input.nextState)) {
    throw new AuthorizationError(
      `Approval bypass blocked: cannot transition finding directly from ${input.currentState} to ${input.nextState}.`,
      403,
      "FINDING_APPROVAL_BYPASS_BLOCKED"
    );
  }

  if (
    input.nextState === KnowledgeFindingState.APPROVED_FOR_DEPLOYMENT &&
    !input.educatorApproved
  ) {
    throw new AuthorizationError(
      "Independent educator approval is required before deployment approval.",
      403,
      "EDUCATOR_APPROVAL_REQUIRED"
    );
  }
}

export async function upsertSyntheticKnowledgeFinding(input: {
  findingKey: string;
  researchQuestion: string;
  learningObjective: string;
  misconceptionCategory: string;
  teachingStrategyKey: string;
  educationalContext: string;
  outcomeDefinition: string;
  evidenceType: string;
  sampleSize: number;
  estimatedEffect: number;
  uncertaintySummary: string;
  knownLimitations: string[];
  protocolVersion: string;
  state: Exclude<KnowledgeFindingState, "APPROVED_FOR_DEPLOYMENT">;
  curriculumConstraints: string;
  rollbackInfo: string;
}) {
  return withVault3IpRole((tx) =>
    tx.educationalKnowledgeFinding.upsert({
      where: { findingKey: input.findingKey },
      update: {
        sampleSize: input.sampleSize,
        estimatedEffect: input.estimatedEffect,
        uncertaintySummary: input.uncertaintySummary,
        knownLimitationsJson: input.knownLimitations,
        state: input.state,
        approvalHistoryJson: [
          {
            timestamp: new Date().toISOString(),
            state: input.state,
            actor: "SYNTHETIC_RESEARCH_ENGINE_PHASE5A",
            note: "Synthetic finding recorded; ineligible for production deployment.",
          },
        ],
      },
      create: {
        findingKey: input.findingKey,
        version: "1.0.0",
        isSyntheticDataDerived: true,
        researchQuestion: input.researchQuestion,
        learningObjective: input.learningObjective,
        misconceptionCategory: input.misconceptionCategory,
        teachingStrategyKey: input.teachingStrategyKey,
        educationalContext: input.educationalContext,
        outcomeDefinition: input.outcomeDefinition,
        evidenceType: input.evidenceType,
        sampleSize: input.sampleSize,
        estimatedEffect: input.estimatedEffect,
        uncertaintySummary: input.uncertaintySummary,
        knownLimitationsJson: input.knownLimitations,
        protocolVersion: input.protocolVersion,
        state: input.state,
        approvalHistoryJson: [
          {
            timestamp: new Date().toISOString(),
            state: input.state,
            actor: "SYNTHETIC_RESEARCH_ENGINE_PHASE5A",
            note: "Initial synthetic finding staged for replication and educator review.",
          },
        ],
        curriculumConstraints: input.curriculumConstraints,
        rollbackInfo: input.rollbackInfo,
      },
    })
  );
}

export async function listVault3KnowledgeFindings() {
  return withVault3IpRole((tx) =>
    tx.educationalKnowledgeFinding.findMany({
      orderBy: { updatedAt: "desc" },
      take: 30,
    })
  );
}
