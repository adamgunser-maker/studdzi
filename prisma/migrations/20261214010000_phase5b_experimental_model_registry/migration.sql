-- Phase 5B: Vault 3 Experimental Model Registry
CREATE TYPE "ModelDeploymentEligibility" AS ENUM (
  'SYNTHETIC_EXPERIMENTAL_ONLY',
  'SHADOW_EVALUATION_ONLY',
  'PENDING_EDUCATOR_AND_SAFETY_REVIEW',
  'APPROVED_FOR_CONTROLLED_PILOT',
  'RETIRED'
);

CREATE TABLE "ExperimentalModelRecord" (
  "id" TEXT NOT NULL,
  "modelName" TEXT NOT NULL,
  "modelVersion" TEXT NOT NULL,
  "architecture" TEXT NOT NULL,
  "trainingCodeVersion" TEXT NOT NULL,
  "datasetProvenance" TEXT NOT NULL,
  "isTrainedExclusivelySynthetic" BOOLEAN NOT NULL DEFAULT true,
  "featureSchemaJson" JSONB NOT NULL DEFAULT '{}',
  "parametersArtifactPath" TEXT NOT NULL,
  "artifactSha256" TEXT NOT NULL,
  "evaluationResultsJson" JSONB NOT NULL DEFAULT '{}',
  "dependencyLicencesJson" JSONB NOT NULL DEFAULT '[]',
  "ownershipAndRightsNotes" TEXT NOT NULL,
  "deploymentEligibility" "ModelDeploymentEligibility" NOT NULL DEFAULT 'SYNTHETIC_EXPERIMENTAL_ONLY',
  "approvalHistoryJson" JSONB NOT NULL DEFAULT '[]',
  "rollbackInfo" TEXT NOT NULL,
  "knownLimitationsJson" JSONB NOT NULL DEFAULT '[]',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ExperimentalModelRecord_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ExperimentalModelRecord_modelVersion_key" ON "ExperimentalModelRecord"("modelVersion");
CREATE INDEX "ExperimentalModelRecord_deploymentEligibility_idx" ON "ExperimentalModelRecord"("deploymentEligibility");
CREATE INDEX "ExperimentalModelRecord_modelName_idx" ON "ExperimentalModelRecord"("modelName");

-- Strict Vault 3 isolation: grant ONLY to studdzi_vault3_ip
REVOKE ALL ON TABLE "ExperimentalModelRecord" FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "ExperimentalModelRecord" TO studdzi_vault3_ip;
