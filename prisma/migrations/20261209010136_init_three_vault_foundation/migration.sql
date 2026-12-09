-- CreateEnum
CREATE TYPE "Role" AS ENUM ('STUDENT', 'GUARDIAN', 'ADMIN');

-- CreateEnum
CREATE TYPE "EducationalStage" AS ENUM ('PRIMARY', 'SECONDARY', 'UNIVERSITY');

-- CreateEnum
CREATE TYPE "AgeBand" AS ENUM ('AGE_6_8', 'AGE_9_11', 'AGE_12_14', 'AGE_15_17', 'AGE_18_PLUS');

-- CreateEnum
CREATE TYPE "GuardianLinkStatus" AS ENUM ('PENDING', 'ACTIVE', 'REVOKED');

-- CreateEnum
CREATE TYPE "ResourceTrustLevel" AS ENUM ('UNTRUSTED_PENDING_SCAN', 'SCANNED_CURRICULUM_ALIGNED', 'QUARANTINED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AssessmentStatus" AS ENUM ('UPCOMING', 'IN_PREPARATION', 'COMPLETED');

-- CreateEnum
CREATE TYPE "StudySessionStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'SAFETY_PAUSED');

-- CreateEnum
CREATE TYPE "ConsentType" AS ENUM ('TERMS_OF_USE', 'PRIVACY_NOTICE', 'GUARDIAN_SUPERVISION', 'RESEARCH_PARTICIPATION', 'RESOURCE_PROCESSING');

-- CreateEnum
CREATE TYPE "ConsentStatus" AS ENUM ('GRANTED', 'WITHDRAWN', 'EXPIRED');

-- CreateEnum
CREATE TYPE "GovernanceRequestType" AS ENUM ('EXPORT', 'DELETION', 'RETENTION_REVIEW');

-- CreateEnum
CREATE TYPE "GovernanceRequestStatus" AS ENUM ('REQUESTED', 'IN_REVIEW', 'COMPLETED', 'REJECTED');

-- CreateEnum
CREATE TYPE "VaultBoundary" AS ENUM ('VAULT_1_PRIVATE', 'VAULT_2_RESEARCH', 'VAULT_3_IP');

-- CreateEnum
CREATE TYPE "AuditOutcome" AS ENUM ('ALLOWED', 'DENIED', 'SAFETY_BLOCKED', 'ERROR');

-- CreateEnum
CREATE TYPE "ModelLifecycleStatus" AS ENUM ('CANDIDATE', 'VALIDATED', 'ACTIVE', 'ROLLED_BACK', 'DEPRECATED');

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "externalAuthId" TEXT,
    "isSynthetic" BOOLEAN NOT NULL DEFAULT true,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentProfile" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "educationalStage" "EducationalStage" NOT NULL,
    "ageBand" "AgeBand" NOT NULL,
    "country" TEXT NOT NULL,
    "curriculumFramework" TEXT NOT NULL,
    "learningGoals" JSONB NOT NULL DEFAULT '[]',
    "preferredInteractionMethods" JSONB NOT NULL DEFAULT '[]',
    "optionalSupportPreferences" JSONB NOT NULL DEFAULT '[]',
    "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false,
    "guardianApprovalRequired" BOOLEAN NOT NULL DEFAULT true,
    "retentionPolicyDays" INTEGER NOT NULL DEFAULT 365,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GuardianRelationship" (
    "id" TEXT NOT NULL,
    "guardianAccountId" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "relationshipType" TEXT NOT NULL DEFAULT 'PARENT_OR_GUARDIAN',
    "status" "GuardianLinkStatus" NOT NULL DEFAULT 'PENDING',
    "canViewProgress" BOOLEAN NOT NULL DEFAULT true,
    "canManageConsent" BOOLEAN NOT NULL DEFAULT true,
    "canManageResources" BOOLEAN NOT NULL DEFAULT true,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GuardianRelationship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subject" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "curriculumFramework" TEXT NOT NULL,
    "educationalStage" "EducationalStage" NOT NULL,
    "targetLevel" TEXT NOT NULL,
    "accentToken" TEXT NOT NULL DEFAULT 'sage',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CurriculumObjective" (
    "id" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "strand" TEXT NOT NULL,
    "approvedMethods" JSONB NOT NULL DEFAULT '[]',
    "prohibitedShortcuts" JSONB NOT NULL DEFAULT '[]',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CurriculumObjective_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EducationalResource" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "sha256Checksum" TEXT NOT NULL,
    "provenance" TEXT NOT NULL DEFAULT 'STUDENT_UPLOAD_SYNTHETIC',
    "trustLevel" "ResourceTrustLevel" NOT NULL DEFAULT 'UNTRUSTED_PENDING_SCAN',
    "retentionExpiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EducationalResource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeacherInstruction" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "instructionText" TEXT NOT NULL,
    "approvedMethods" JSONB NOT NULL DEFAULT '[]',
    "assessmentCriteria" JSONB NOT NULL DEFAULT '[]',
    "sourceProvenance" TEXT NOT NULL DEFAULT 'SYNTHETIC_CLASSROOM_BRIEF',
    "verifiedByTeacherOrSchool" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeacherInstruction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Assessment" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "assessmentType" TEXT NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "weightingPercent" INTEGER NOT NULL DEFAULT 20,
    "readinessScore" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "status" "AssessmentStatus" NOT NULL DEFAULT 'UPCOMING',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Assessment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudySession" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "objectiveId" TEXT,
    "status" "StudySessionStatus" NOT NULL DEFAULT 'ACTIVE',
    "selectedStrategyKey" TEXT NOT NULL,
    "aiProviderId" TEXT NOT NULL DEFAULT 'deterministic-mock-v1',
    "safetyChecksPassed" BOOLEAN NOT NULL DEFAULT true,
    "safetyFlagsCount" INTEGER NOT NULL DEFAULT 0,
    "turnCount" INTEGER NOT NULL DEFAULT 0,
    "summaryJson" JSONB NOT NULL DEFAULT '{}',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudySession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LearningOutcome" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "objectiveId" TEXT,
    "studySessionId" TEXT,
    "outcomeType" TEXT NOT NULL,
    "scoreNormalized" DOUBLE PRECISION NOT NULL,
    "confidenceBand" TEXT NOT NULL,
    "misconceptionTags" JSONB NOT NULL DEFAULT '[]',
    "strategyKeyUsed" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LearningOutcome_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MasteryEstimate" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "objectiveId" TEXT NOT NULL,
    "masteryLevel" DOUBLE PRECISION NOT NULL,
    "confidenceInterval" DOUBLE PRECISION NOT NULL DEFAULT 0.15,
    "evidenceCount" INTEGER NOT NULL DEFAULT 0,
    "misconceptionNotes" JSONB NOT NULL DEFAULT '[]',
    "lastAssessedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MasteryEstimate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsentRecord" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "studentProfileId" TEXT,
    "grantedByAccountId" TEXT NOT NULL,
    "consentType" "ConsentType" NOT NULL,
    "policyVersion" TEXT NOT NULL,
    "status" "ConsentStatus" NOT NULL DEFAULT 'GRANTED',
    "provenance" TEXT NOT NULL DEFAULT 'SYNTHETIC_ONBOARDING',
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "withdrawnAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConsentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResearchEligibility" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "researchOptIn" BOOLEAN NOT NULL DEFAULT false,
    "guardianCoSigned" BOOLEAN NOT NULL DEFAULT false,
    "consentPolicyVersion" TEXT,
    "pseudonymousCohortToken" TEXT,
    "lastReviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResearchEligibility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataGovernanceRequest" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "studentProfileId" TEXT,
    "requestType" "GovernanceRequestType" NOT NULL,
    "status" "GovernanceRequestStatus" NOT NULL DEFAULT 'REQUESTED',
    "notes" TEXT,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "DataGovernanceRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditEvent" (
    "id" TEXT NOT NULL,
    "actorAccountId" TEXT,
    "actorRole" "Role",
    "targetAccountId" TEXT,
    "targetStudentId" TEXT,
    "vaultBoundary" "VaultBoundary" NOT NULL,
    "action" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "resourceId" TEXT,
    "outcome" "AuditOutcome" NOT NULL,
    "reason" TEXT,
    "metadataJson" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MinimisedResearchOutcome" (
    "id" TEXT NOT NULL,
    "cohortBucket" TEXT NOT NULL,
    "educationalStage" "EducationalStage" NOT NULL,
    "curriculumFramework" TEXT NOT NULL,
    "strategyKey" TEXT NOT NULL,
    "preMasteryBand" TEXT NOT NULL,
    "postMasteryBand" TEXT NOT NULL,
    "outcomeDeltaBand" TEXT NOT NULL,
    "consentPolicyVersion" TEXT NOT NULL,
    "isSynthetic" BOOLEAN NOT NULL DEFAULT true,
    "ingestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MinimisedResearchOutcome_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TeachingStrategy" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "pedagogicalFamily" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "applicableStages" JSONB NOT NULL DEFAULT '[]',
    "evidenceSummary" TEXT NOT NULL,
    "promptTemplateRef" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "version" TEXT NOT NULL DEFAULT '1.0.0',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TeachingStrategy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModelVersionMetadata" (
    "id" TEXT NOT NULL,
    "modelFamily" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "status" "ModelLifecycleStatus" NOT NULL DEFAULT 'CANDIDATE',
    "algorithmSpec" TEXT NOT NULL,
    "trainingDataProvenance" TEXT NOT NULL,
    "validationMetricsJson" JSONB NOT NULL DEFAULT '{}',
    "safetyAuditPassed" BOOLEAN NOT NULL DEFAULT false,
    "rollbackTargetVersion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "activatedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ModelVersionMetadata_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Account_email_key" ON "Account"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Account_externalAuthId_key" ON "Account"("externalAuthId");

-- CreateIndex
CREATE INDEX "Account_role_idx" ON "Account"("role");

-- CreateIndex
CREATE INDEX "Account_isSynthetic_idx" ON "Account"("isSynthetic");

-- CreateIndex
CREATE UNIQUE INDEX "StudentProfile_accountId_key" ON "StudentProfile"("accountId");

-- CreateIndex
CREATE INDEX "StudentProfile_educationalStage_idx" ON "StudentProfile"("educationalStage");

-- CreateIndex
CREATE INDEX "StudentProfile_curriculumFramework_idx" ON "StudentProfile"("curriculumFramework");

-- CreateIndex
CREATE INDEX "GuardianRelationship_studentProfileId_idx" ON "GuardianRelationship"("studentProfileId");

-- CreateIndex
CREATE INDEX "GuardianRelationship_status_idx" ON "GuardianRelationship"("status");

-- CreateIndex
CREATE UNIQUE INDEX "GuardianRelationship_guardianAccountId_studentProfileId_key" ON "GuardianRelationship"("guardianAccountId", "studentProfileId");

-- CreateIndex
CREATE INDEX "Subject_studentProfileId_idx" ON "Subject"("studentProfileId");

-- CreateIndex
CREATE INDEX "CurriculumObjective_subjectId_idx" ON "CurriculumObjective"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "EducationalResource_storageKey_key" ON "EducationalResource"("storageKey");

-- CreateIndex
CREATE INDEX "EducationalResource_studentProfileId_idx" ON "EducationalResource"("studentProfileId");

-- CreateIndex
CREATE INDEX "EducationalResource_subjectId_idx" ON "EducationalResource"("subjectId");

-- CreateIndex
CREATE INDEX "EducationalResource_trustLevel_idx" ON "EducationalResource"("trustLevel");

-- CreateIndex
CREATE INDEX "TeacherInstruction_studentProfileId_idx" ON "TeacherInstruction"("studentProfileId");

-- CreateIndex
CREATE INDEX "TeacherInstruction_subjectId_idx" ON "TeacherInstruction"("subjectId");

-- CreateIndex
CREATE INDEX "Assessment_studentProfileId_idx" ON "Assessment"("studentProfileId");

-- CreateIndex
CREATE INDEX "Assessment_dueDate_idx" ON "Assessment"("dueDate");

-- CreateIndex
CREATE INDEX "StudySession_studentProfileId_idx" ON "StudySession"("studentProfileId");

-- CreateIndex
CREATE INDEX "StudySession_subjectId_idx" ON "StudySession"("subjectId");

-- CreateIndex
CREATE INDEX "LearningOutcome_studentProfileId_idx" ON "LearningOutcome"("studentProfileId");

-- CreateIndex
CREATE INDEX "LearningOutcome_subjectId_idx" ON "LearningOutcome"("subjectId");

-- CreateIndex
CREATE INDEX "LearningOutcome_recordedAt_idx" ON "LearningOutcome"("recordedAt");

-- CreateIndex
CREATE INDEX "MasteryEstimate_studentProfileId_idx" ON "MasteryEstimate"("studentProfileId");

-- CreateIndex
CREATE INDEX "MasteryEstimate_subjectId_idx" ON "MasteryEstimate"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "MasteryEstimate_studentProfileId_objectiveId_key" ON "MasteryEstimate"("studentProfileId", "objectiveId");

-- CreateIndex
CREATE INDEX "ConsentRecord_accountId_idx" ON "ConsentRecord"("accountId");

-- CreateIndex
CREATE INDEX "ConsentRecord_studentProfileId_idx" ON "ConsentRecord"("studentProfileId");

-- CreateIndex
CREATE INDEX "ConsentRecord_consentType_status_idx" ON "ConsentRecord"("consentType", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchEligibility_studentProfileId_key" ON "ResearchEligibility"("studentProfileId");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchEligibility_pseudonymousCohortToken_key" ON "ResearchEligibility"("pseudonymousCohortToken");

-- CreateIndex
CREATE INDEX "ResearchEligibility_researchOptIn_idx" ON "ResearchEligibility"("researchOptIn");

-- CreateIndex
CREATE INDEX "DataGovernanceRequest_accountId_idx" ON "DataGovernanceRequest"("accountId");

-- CreateIndex
CREATE INDEX "DataGovernanceRequest_status_idx" ON "DataGovernanceRequest"("status");

-- CreateIndex
CREATE INDEX "AuditEvent_actorAccountId_idx" ON "AuditEvent"("actorAccountId");

-- CreateIndex
CREATE INDEX "AuditEvent_targetStudentId_idx" ON "AuditEvent"("targetStudentId");

-- CreateIndex
CREATE INDEX "AuditEvent_vaultBoundary_idx" ON "AuditEvent"("vaultBoundary");

-- CreateIndex
CREATE INDEX "AuditEvent_outcome_idx" ON "AuditEvent"("outcome");

-- CreateIndex
CREATE INDEX "AuditEvent_createdAt_idx" ON "AuditEvent"("createdAt");

-- CreateIndex
CREATE INDEX "MinimisedResearchOutcome_educationalStage_strategyKey_idx" ON "MinimisedResearchOutcome"("educationalStage", "strategyKey");

-- CreateIndex
CREATE INDEX "MinimisedResearchOutcome_cohortBucket_idx" ON "MinimisedResearchOutcome"("cohortBucket");

-- CreateIndex
CREATE UNIQUE INDEX "TeachingStrategy_key_key" ON "TeachingStrategy"("key");

-- CreateIndex
CREATE INDEX "TeachingStrategy_pedagogicalFamily_idx" ON "TeachingStrategy"("pedagogicalFamily");

-- CreateIndex
CREATE INDEX "TeachingStrategy_isActive_idx" ON "TeachingStrategy"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "ModelVersionMetadata_version_key" ON "ModelVersionMetadata"("version");

-- CreateIndex
CREATE INDEX "ModelVersionMetadata_modelFamily_status_idx" ON "ModelVersionMetadata"("modelFamily", "status");

-- AddForeignKey
ALTER TABLE "StudentProfile" ADD CONSTRAINT "StudentProfile_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuardianRelationship" ADD CONSTRAINT "GuardianRelationship_guardianAccountId_fkey" FOREIGN KEY ("guardianAccountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GuardianRelationship" ADD CONSTRAINT "GuardianRelationship_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CurriculumObjective" ADD CONSTRAINT "CurriculumObjective_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EducationalResource" ADD CONSTRAINT "EducationalResource_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EducationalResource" ADD CONSTRAINT "EducationalResource_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherInstruction" ADD CONSTRAINT "TeacherInstruction_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeacherInstruction" ADD CONSTRAINT "TeacherInstruction_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Assessment" ADD CONSTRAINT "Assessment_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Assessment" ADD CONSTRAINT "Assessment_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudySession" ADD CONSTRAINT "StudySession_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudySession" ADD CONSTRAINT "StudySession_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudySession" ADD CONSTRAINT "StudySession_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "CurriculumObjective"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningOutcome" ADD CONSTRAINT "LearningOutcome_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningOutcome" ADD CONSTRAINT "LearningOutcome_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningOutcome" ADD CONSTRAINT "LearningOutcome_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "CurriculumObjective"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearningOutcome" ADD CONSTRAINT "LearningOutcome_studySessionId_fkey" FOREIGN KEY ("studySessionId") REFERENCES "StudySession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MasteryEstimate" ADD CONSTRAINT "MasteryEstimate_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MasteryEstimate" ADD CONSTRAINT "MasteryEstimate_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MasteryEstimate" ADD CONSTRAINT "MasteryEstimate_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "CurriculumObjective"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentRecord" ADD CONSTRAINT "ConsentRecord_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentRecord" ADD CONSTRAINT "ConsentRecord_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentRecord" ADD CONSTRAINT "ConsentRecord_grantedByAccountId_fkey" FOREIGN KEY ("grantedByAccountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResearchEligibility" ADD CONSTRAINT "ResearchEligibility_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataGovernanceRequest" ADD CONSTRAINT "DataGovernanceRequest_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataGovernanceRequest" ADD CONSTRAINT "DataGovernanceRequest_studentProfileId_fkey" FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_actorAccountId_fkey" FOREIGN KEY ("actorAccountId") REFERENCES "Account"("id") ON DELETE SET NULL ON UPDATE CASCADE;
