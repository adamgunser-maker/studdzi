import { NextResponse } from "next/server";
import { z } from "zod";
import { AuditOutcome, VaultBoundary } from "@prisma/client";
import { getServerSession } from "@/lib/auth/session";
import { assertRole, logAuditEvent } from "@/lib/auth/authorization";
import { AuthorizationError } from "@/lib/auth/types";
import {
  DEFAULT_SYNTHETIC_PROTOCOLS,
  analyzeCollectiveResearchCohort,
} from "@/modules/collective-intelligence/research-engine";
import { generateSyntheticPopulationCohort } from "@/modules/collective-intelligence/synthetic-population";
import { runSection15EducationalResearchDemo } from "@/modules/collective-intelligence/shadow-mode";
import {
  listVault3KnowledgeFindings,
  upsertSyntheticKnowledgeFinding,
} from "@/modules/collective-intelligence/knowledge-registry";
import { PRODUCTION_VAULT2_INGESTION_ENABLED } from "@/modules/collective-intelligence/consent-gateway";
import {
  listVault3ExperimentalModels,
  syncStatisticalPrototypeToVault3Registry,
} from "@/modules/slm/model-registry";
import { runFourWayStrategyBenchmark } from "@/modules/evaluation/phase5b-strategy-benchmark";
import { runMultiSeedScientificValidation } from "@/modules/collective-intelligence/scientific-validation";

const runResearchSchema = z.object({
  cohortSize: z.union([z.literal(100), z.literal(1000), z.literal(10000)]),
  scenarioMode: z.enum([
    "GENUINE_FRACTION_DENOMINATOR_IMPROVEMENT",
    "CONFOUNDED_SELECTION_BIAS_SIMPSON",
    "MIXED_MULTI_STAGE_POPULATION",
  ]),
  minCohortSize: z.number().int().min(10).max(200).optional(),
  seed: z.number().int().min(1).max(99999999).optional(),
});

export async function GET() {
  try {
    const session = await getServerSession();
    assertRole(session, ["ADMIN"]);

    const demo = runSection15EducationalResearchDemo();
    const findings = await listVault3KnowledgeFindings();
    await syncStatisticalPrototypeToVault3Registry();
    const experimentalModels = await listVault3ExperimentalModels();
    const strategyBenchmark = runFourWayStrategyBenchmark();
    const scientificValidation = runMultiSeedScientificValidation({
      repetitions: 3,
      cohortSizes: [100, 1000],
    });

    await logAuditEvent({
      actorAccountId: session.accountId,
      actorRole: session.role,
      vaultBoundary: VaultBoundary.VAULT_2_RESEARCH,
      action: "ADMIN_RESEARCH_WORKSPACE_READ",
      resourceType: "SyntheticResearchWorkspace",
      outcome: AuditOutcome.ALLOWED,
      metadata: { syntheticOnly: true },
    });

    return NextResponse.json({
      banner:
        "SYNTHETIC RESEARCH ENVIRONMENT ONLY — ZERO REAL STUDENT DATA · PRODUCTION VAULT 2 DISABLED · EXPERIMENTAL MODELS BARRED FROM ACTIVE TUTORING",
      productionVault2Enabled: PRODUCTION_VAULT2_INGESTION_ENABLED,
      protocols: DEFAULT_SYNTHETIC_PROTOCOLS,
      demo,
      findings,
      experimentalModels,
      strategyBenchmark,
      scientificValidation,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unable to load collective research workspace." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    assertRole(session, ["ADMIN"]);

    const body = await request.json();
    const parsed = runResearchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid synthetic cohort research parameters." },
        { status: 400 }
      );
    }

    const { cohortSize, scenarioMode, minCohortSize, seed } = parsed.data;
    const protocolVersion =
      scenarioMode === "CONFOUNDED_SELECTION_BIAS_SIMPSON"
        ? "proto-5a-confound-audit-v1.0"
        : "proto-5a-frac-v1.0";

    const cohort = generateSyntheticPopulationCohort({
      cohortSize,
      scenarioMode,
      seed,
      protocolVersion,
    });

    const baselineStrategyKey =
      scenarioMode === "CONFOUNDED_SELECTION_BIAS_SIMPSON"
        ? "worked-example-scaffolding"
        : "explicit-instruction";
    const candidateStrategyKey =
      scenarioMode === "CONFOUNDED_SELECTION_BIAS_SIMPSON"
        ? "flash-hint-shortcut"
        : "dual-coding-visual-verbal";

    const analysis = analyzeCollectiveResearchCohort({
      signals: cohort.signals,
      protocolVersion,
      baselineStrategyKey,
      candidateStrategyKey,
      minCohortSize: minCohortSize ?? 25,
    });

    // Record provisional synthetic finding in Vault 3 (never deployable)
    const finding = await upsertSyntheticKnowledgeFinding({
      findingKey: `FINDING-5A-${scenarioMode.slice(0, 12)}`,
      researchQuestion:
        scenarioMode === "CONFOUNDED_SELECTION_BIAS_SIMPSON"
          ? "Confounder audit on flash-hint-shortcut vs worked-example-scaffolding"
          : "Fraction denominator misconception: dual-coding-visual-verbal vs explicit-instruction",
      learningObjective: "OBJ-FRAC-ADD-UNLIKE",
      misconceptionCategory: "added-denominators-directly",
      teachingStrategyKey: candidateStrategyKey,
      educationalContext: `Synthetic ${cohortSize}-student cohort (${scenarioMode})`,
      outcomeDefinition: "Independent mastery & delayed retention",
      evidenceType: analysis.evidenceType,
      sampleSize: analysis.totalSignalsAnalyzed,
      estimatedEffect: analysis.crudeIndependentRiskDiff ?? 0,
      uncertaintySummary: analysis.causalClaimNotice,
      knownLimitations: analysis.confoundingWarnings.map((w) => w.explanation),
      protocolVersion,
      state: analysis.recommendedFindingState,
      curriculumConstraints:
        "Must preserve teacher-required Common Denominator Table and never override safeguarding.",
      rollbackInfo: "Not deployed; shadow-mode synthetic record only.",
    });

    await logAuditEvent({
      actorAccountId: session.accountId,
      actorRole: session.role,
      vaultBoundary: VaultBoundary.VAULT_2_RESEARCH,
      action: "SYNTHETIC_COHORT_AGGREGATION_RUN",
      resourceType: "SyntheticResearchCohort",
      resourceId: cohort.cohortRunId,
      outcome: AuditOutcome.ALLOWED,
      metadata: {
        cohortSize,
        scenarioMode,
        recommendedState: analysis.recommendedFindingState,
        confoundersCount: analysis.confoundingWarnings.length,
      },
    });

    return NextResponse.json({
      cohortRunId: cohort.cohortRunId,
      plantedGroundTruth: cohort.plantedGroundTruth,
      stageCounts: cohort.stageCounts,
      analysis,
      finding,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unable to execute synthetic cohort analysis." },
      { status: 500 }
    );
  }
}
