-- Phase 5A: Vault 3 Collective Research Registry + Column-Level Auth Reader Hardening

CREATE TYPE "KnowledgeFindingState" AS ENUM (
  'HYPOTHESIS',
  'EXPLORATORY_FINDING',
  'REQUIRES_REPLICATION',
  'REQUIRES_EDUCATOR_REVIEW',
  'APPROVED_FOR_CONTROLLED_EVALUATION',
  'APPROVED_FOR_DEPLOYMENT',
  'REJECTED',
  'RETIRED'
);

CREATE TABLE "ResearchProtocolRecord" (
  "id" TEXT NOT NULL,
  "protocolVersion" TEXT NOT NULL,
  "researchQuestion" TEXT NOT NULL,
  "hypothesis" TEXT NOT NULL,
  "eligiblePopulation" TEXT NOT NULL,
  "strategiesComparedJson" JSONB NOT NULL DEFAULT '[]',
  "primaryOutcome" TEXT NOT NULL,
  "secondaryOutcomesJson" JSONB NOT NULL DEFAULT '[]',
  "minimumMeaningfulEffect" DOUBLE PRECISION NOT NULL,
  "sampleSizeAssumptions" TEXT NOT NULL,
  "comparisonMethodology" TEXT NOT NULL,
  "potentialConfoundersJson" JSONB NOT NULL DEFAULT '[]',
  "missingDataHandling" TEXT NOT NULL,
  "stoppingCriteria" TEXT NOT NULL,
  "safetyConstraints" TEXT NOT NULL,
  "analysisPlan" TEXT NOT NULL,
  "approvalStatus" TEXT NOT NULL DEFAULT 'SYNTHETIC_SANDBOX_ONLY',
  "isSyntheticOnly" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ResearchProtocolRecord_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ResearchProtocolRecord_protocolVersion_key" ON "ResearchProtocolRecord"("protocolVersion");

CREATE TABLE "EducationalKnowledgeFinding" (
  "id" TEXT NOT NULL,
  "findingKey" TEXT NOT NULL,
  "version" TEXT NOT NULL DEFAULT '1.0.0',
  "isSyntheticDataDerived" BOOLEAN NOT NULL DEFAULT true,
  "researchQuestion" TEXT NOT NULL,
  "learningObjective" TEXT NOT NULL,
  "misconceptionCategory" TEXT NOT NULL,
  "teachingStrategyKey" TEXT NOT NULL,
  "educationalContext" TEXT NOT NULL,
  "outcomeDefinition" TEXT NOT NULL,
  "evidenceType" TEXT NOT NULL,
  "sampleSize" INTEGER NOT NULL,
  "estimatedEffect" DOUBLE PRECISION NOT NULL,
  "uncertaintySummary" TEXT NOT NULL,
  "knownLimitationsJson" JSONB NOT NULL DEFAULT '[]',
  "protocolVersion" TEXT NOT NULL,
  "state" "KnowledgeFindingState" NOT NULL DEFAULT 'HYPOTHESIS',
  "approvalHistoryJson" JSONB NOT NULL DEFAULT '[]',
  "curriculumConstraints" TEXT NOT NULL,
  "effectiveDate" TIMESTAMP(3),
  "rollbackInfo" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EducationalKnowledgeFinding_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EducationalKnowledgeFinding_findingKey_key" ON "EducationalKnowledgeFinding"("findingKey");
CREATE INDEX "EducationalKnowledgeFinding_state_idx" ON "EducationalKnowledgeFinding"("state");
CREATE INDEX "EducationalKnowledgeFinding_teachingStrategyKey_idx" ON "EducationalKnowledgeFinding"("teachingStrategyKey");

-- Vault 3 least-privilege grants for ResearchProtocolRecord and EducationalKnowledgeFinding
GRANT SELECT, INSERT, UPDATE ON "ResearchProtocolRecord", "EducationalKnowledgeFinding" TO studdzi_vault3_ip;

-- Phase 4B Remediation (Section 2): Column-level least privilege on StudentProfile for studdzi_auth_reader
-- Revoke table-wide SELECT so auth role can NEVER read learningGoals, country, curriculumFramework,
-- preferredStudyMinutes, or any non-auth profile fields.
REVOKE SELECT ON "StudentProfile" FROM studdzi_auth_reader;
GRANT SELECT ("id", "accountId", "educationalStage", "ageBand") ON "StudentProfile" TO studdzi_auth_reader;
