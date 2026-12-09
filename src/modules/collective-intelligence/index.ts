import { prisma } from "@/lib/db";

/**
 * MODULE: Collective Intelligence (Vault 2)
 * ============================================================================
 * Responsibility:
 *   Privacy-protected learning research and validated pedagogical improvements
 *   across opted-in cohorts.
 *
 * Non-Negotiable Privacy Rules:
 *   1. Research participation is OPTIONAL and DISABLED BY DEFAULT.
 *   2. Collective research collection is COMPLETELY DISABLED in Phase 1.
 *   3. Removing names does NOT make educational data anonymous; future Vault 2
 *      pipelines must enforce k-anonymity, coarse banding, quasi-identifier
 *      suppression, and formal legal/ethics sign-off.
 *   4. Raw student conversations, uploaded schoolwork, personal information,
 *      and medical diagnoses are NEVER eligible for Vault 2 or model training.
 *
 * Phase 1 Status:
 *   - IMPLEMENTED: Vault 2 schema boundary, collection-disabled enforcement,
 *     prohibited-field guard, and cohort summary status read.
 *   - NOT_YET_IMPLEMENTED: Privacy-preserving aggregation pipeline, differential
 *     privacy / k-anonymity verification, research ethics governance tooling.
 */

export const COLLECTIVE_INTELLIGENCE_STATUS = Object.freeze({
  module: "collective-intelligence",
  vault: "VAULT_2_RESEARCH",
  phase: "PHASE_1_FOUNDATION",
  collectionEnabled: false,
  implemented: [
    "Isolated Vault 2 MinimisedResearchOutcome schema with zero Vault 1 foreign keys",
    "Hard-coded Phase 1 collection kill-switch",
    "Prohibited raw-data ingestion guard",
  ],
  notYetImplemented: [
    "Opt-in minimised outcome ETL pipeline (requires legal & ethics approval)",
    "k-anonymity and quasi-identifier re-identification testing",
    "Validated Vault 2 -> Vault 3 insight promotion workflow",
  ],
});

const PROHIBITED_RESEARCH_KEYS = new Set([
  "name",
  "displayName",
  "email",
  "studentProfileId",
  "accountId",
  "rawMessage",
  "conversation",
  "schoolwork",
  "uploadedDocument",
  "diagnosis",
  "medicalNotes",
]);

export function assertPayloadContainsNoProhibitedResearchFields(
  payload: Record<string, unknown>
): void {
  for (const key of Object.keys(payload)) {
    if (PROHIBITED_RESEARCH_KEYS.has(key)) {
      throw new Error(
        `Vault 2 boundary violation: prohibited field "${key}" cannot enter research storage.`
      );
    }
  }
}

export async function attemptVault2Ingestion(
  payload: Record<string, unknown>
): Promise<{ accepted: false; reason: string }> {
  assertPayloadContainsNoProhibitedResearchFields(payload);
  return {
    accepted: false,
    reason:
      "Collective research collection is disabled in Phase 1 (Technical Foundation).",
  };
}

export async function getVault2StatusSummary() {
  const [totalVault2Rows, optedInProfiles, totalProfiles] = await Promise.all([
    prisma.minimisedResearchOutcome.count(),
    prisma.researchEligibility.count({ where: { researchOptIn: true } }),
    prisma.researchEligibility.count(),
  ]);

  return {
    collectionEnabled: false,
    totalVault2Rows,
    optedInProfiles,
    totalProfiles,
    anonymisationWarning:
      "Removing names alone does not anonymise student records. Vault 2 ingestion requires formal privacy engineering and legal review before activation.",
  };
}
