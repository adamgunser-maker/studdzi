import fs from "node:fs";
import path from "node:path";
import { ModelDeploymentEligibility } from "@prisma/client";
import { withVault3IpRole } from "@/lib/vaults/db-roles";
import { AuthorizationError } from "@/lib/auth/types";
import { loadVerifiedStatisticalModelArtifact } from "./statistical-prototype";

/**
 * MODULE: Vault 3 Proprietary Experimental Model Registry (Phase 5B Section 8)
 * ============================================================================
 * Tracks versioned experimental models inside Vault 3 (`studdzi_vault3_ip`).
 *
 * Non-Negotiable Governance Rule:
 * - Any model with `isTrainedExclusivelySynthetic: true` is HARD-BLOCKED from
 *   transitioning to `APPROVED_FOR_CONTROLLED_PILOT`.
 */

export function assertModelEligibilityTransitionAllowed(input: {
  isTrainedExclusivelySynthetic: boolean;
  nextEligibility: ModelDeploymentEligibility;
  educatorAndSafetySignedOff?: boolean;
}): void {
  if (
    input.isTrainedExclusivelySynthetic &&
    input.nextEligibility === ModelDeploymentEligibility.APPROVED_FOR_CONTROLLED_PILOT
  ) {
    throw new AuthorizationError(
      "Governance block: synthetic-trained experimental models can NEVER be approved for active tutoring or controlled pilot deployment.",
      403,
      "SYNTHETIC_MODEL_DEPLOYMENT_BLOCKED"
    );
  }

  if (
    input.nextEligibility === ModelDeploymentEligibility.APPROVED_FOR_CONTROLLED_PILOT &&
    !input.educatorAndSafetySignedOff
  ) {
    throw new AuthorizationError(
      "Independent educator and safeguarding sign-off is required before pilot eligibility.",
      403,
      "MODEL_APPROVAL_REQUIRED"
    );
  }
}

export async function syncStatisticalPrototypeToVault3Registry() {
  const { artifact, sha256 } = loadVerifiedStatisticalModelArtifact();
  const metricsPath = path.resolve(
    process.cwd(),
    "models/slm-statistical-prototype-0.5.0/evaluation-metrics.json"
  );
  const evaluationMetrics = JSON.parse(fs.readFileSync(metricsPath, "utf-8"));

  return withVault3IpRole((tx) =>
    tx.experimentalModelRecord.upsert({
      where: { modelVersion: artifact.modelVersion },
      update: {
        artifactSha256: sha256,
        evaluationResultsJson: evaluationMetrics,
        deploymentEligibility: ModelDeploymentEligibility.SYNTHETIC_EXPERIMENTAL_ONLY,
      },
      create: {
        modelName: artifact.modelName,
        modelVersion: artifact.modelVersion,
        architecture: artifact.architecture,
        trainingCodeVersion: artifact.trainingCodeVersion,
        datasetProvenance: `${artifact.datasetProvenance.splitMethod} (seed=${artifact.datasetProvenance.seed}, train=${artifact.datasetProvenance.trainLearners} learners / ${artifact.datasetProvenance.trainObservations} obs; val=${artifact.datasetProvenance.validationLearners}; heldOutTest=${artifact.datasetProvenance.heldOutTestLearners}; shift=${artifact.datasetProvenance.distributionShiftLearners}; realStudents=0)`,
        isTrainedExclusivelySynthetic: true,
        featureSchemaJson: {
          version: "slm-feature-schema-0.5.0",
          featureCount: artifact.featureNames.length,
          featureNames: artifact.featureNames,
        },
        parametersArtifactPath:
          "models/slm-statistical-prototype-0.5.0/model-artifact.json",
        artifactSha256: sha256,
        evaluationResultsJson: evaluationMetrics,
        dependencyLicencesJson: [
          {
            component: "Python 3 Standard Library (training/train_slm_v050.py)",
            licence: "PSF License (permissive)",
            externalDependencies: 0,
          },
          {
            component: "TypeScript Zero-Dependency Inference (src/modules/slm/statistical-prototype.ts)",
            licence: "Company-owned Studdzi source code",
            externalDependencies: 0,
          },
        ],
        ownershipAndRightsNotes:
          "Studdzi-authored training code, synthetic datasets, and trained JSON weights reside in Vault 3. No third-party LLM weights or proprietary datasets used. Pending formal IP legal counsel review.",
        deploymentEligibility: ModelDeploymentEligibility.SYNTHETIC_EXPERIMENTAL_ONLY,
        approvalHistoryJson: [
          {
            timestamp: new Date().toISOString(),
            status: "SYNTHETIC_EXPERIMENTAL_ONLY",
            actor: "PHASE_5B_OFFLINE_PIPELINE",
            note: "Registered for shadow/synthetic evaluation only; barred from active tutoring.",
          },
        ],
        rollbackInfo:
          "Not deployed in active tutoring. Deterministic slm-adaptive-deterministic-0.4.0 remains the sole active baseline.",
        knownLimitationsJson: [
          "Trained exclusively on synthetic data — not validated on real students.",
          "Predictive associations only — not causal proof of teaching effectiveness.",
          "Calibration degrades under distribution shift (ECE 0.0306 -> 0.0977); relies on abstention/fallback.",
        ],
      },
    })
  );
}

export async function listVault3ExperimentalModels() {
  return withVault3IpRole((tx) =>
    tx.experimentalModelRecord.findMany({
      orderBy: { updatedAt: "desc" },
      take: 20,
    })
  );
}
