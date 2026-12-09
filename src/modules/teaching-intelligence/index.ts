import type { EducationalStage } from "@prisma/client";
import { prisma } from "@/lib/db";

/**
 * MODULE: Teaching Intelligence (Vault 3)
 * ============================================================================
 * Responsibility:
 *   Maintains Studdzi's curated catalogue of evidence-based pedagogical
 *   techniques and instructional strategies. Completely decoupled from Vault 1
 *   identifiable student data.
 *
 * Phase 1 Status:
 *   - IMPLEMENTED: Vault 3 TeachingStrategy repository and stage-filtering.
 *   - NOT_YET_IMPLEMENTED: Dynamic pedagogical rubric composer, domain-specific
 *     worked-example generators, and automated literature-evidence scoring.
 */

export const TEACHING_INTELLIGENCE_STATUS = Object.freeze({
  module: "teaching-intelligence",
  vault: "VAULT_3_IP",
  phase: "PHASE_1_FOUNDATION",
  implemented: [
    "Evidence-based teaching strategy catalogue in Vault 3",
    "Educational-stage eligibility filtering",
  ],
  notYetImplemented: [
    "Subject-specific pedagogical sequence planner",
    "Automated misconception-to-strategy mapping from validated Vault 2 research",
  ],
});

export interface TeachingStrategyDescriptor {
  key: string;
  name: string;
  pedagogicalFamily: string;
  description: string;
  applicableStages: EducationalStage[];
  evidenceSummary: string;
  version: string;
}

export async function listActiveTeachingStrategies(
  stage?: EducationalStage
): Promise<TeachingStrategyDescriptor[]> {
  const rows = await prisma.teachingStrategy.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  const mapped: TeachingStrategyDescriptor[] = rows.map((row) => ({
    key: row.key,
    name: row.name,
    pedagogicalFamily: row.pedagogicalFamily,
    description: row.description,
    applicableStages: Array.isArray(row.applicableStages)
      ? (row.applicableStages as EducationalStage[])
      : [],
    evidenceSummary: row.evidenceSummary,
    version: row.version,
  }));

  if (!stage) return mapped;
  return mapped.filter((s) => s.applicableStages.includes(stage));
}
