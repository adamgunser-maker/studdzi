-- CreateEnum
CREATE TYPE "ProcessingStatus" AS ENUM ('PENDING', 'QUARANTINED', 'EXTRACTED', 'NEEDS_REVIEW', 'APPROVED', 'FAILED', 'DELETED');

-- CreateEnum
CREATE TYPE "ExtractionMethod" AS ENUM ('GENUINE_PLAIN_TEXT', 'GENUINE_PDF_TEXT', 'SYNTHETIC_OCR_FIXTURE', 'MANUAL_ENTRY');

-- CreateEnum
CREATE TYPE "EvidenceOrigin" AS ENUM ('EXPLICIT_SOURCE', 'INFERRED_INTERPRETATION', 'USER_CONFIRMED', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "ConfirmedByKind" AS ENUM ('NONE', 'STUDENT', 'GUARDIAN', 'VERIFIED_TEACHER');

-- CreateEnum
CREATE TYPE "ScopeStatus" AS ENUM ('DRAFT', 'NEEDS_CLARIFICATION', 'APPROVED', 'INVALIDATED', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "QuestionStatus" AS ENUM ('OPEN', 'RESOLVED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "MasteryEvidenceKind" AS ENUM ('ESTIMATED', 'DEMONSTRATED');

-- AlterTable
ALTER TABLE "EducationalResource" ADD COLUMN     "assessmentId" TEXT,
ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "displayOrder" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "pageCount" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "processingStatus" "ProcessingStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "quarantineReason" TEXT;

-- CreateTable
CREATE TABLE "ResourcePage" (
    "id" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "sha256Checksum" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResourcePage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExtractedContent" (
    "id" TEXT NOT NULL,
    "resourcePageId" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "extractionMethod" "ExtractionMethod" NOT NULL,
    "rawExtractedText" TEXT NOT NULL,
    "correctedText" TEXT,
    "headingsJson" JSONB NOT NULL DEFAULT '[]',
    "questionNumbersJson" JSONB NOT NULL DEFAULT '[]',
    "flaggedItemsJson" JSONB NOT NULL DEFAULT '[]',
    "confidenceScore" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "processingErrorsJson" JSONB NOT NULL DEFAULT '[]',
    "correctionHistoryJson" JSONB NOT NULL DEFAULT '[]',
    "isManuallyCorrected" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExtractedContent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApprovedTeachingMethod" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "assessmentId" TEXT,
    "topicName" TEXT NOT NULL,
    "methodName" TEXT NOT NULL,
    "methodDescription" TEXT NOT NULL,
    "requiredWorkingStepsJson" JSONB NOT NULL DEFAULT '[]',
    "prohibitedAlternativesJson" JSONB NOT NULL DEFAULT '[]',
    "origin" "EvidenceOrigin" NOT NULL DEFAULT 'EXPLICIT_SOURCE',
    "confirmedByKind" "ConfirmedByKind" NOT NULL DEFAULT 'NONE',
    "confirmedByAccountId" TEXT,
    "confidenceScore" DOUBLE PRECISION NOT NULL DEFAULT 0.9,
    "sourceResourceId" TEXT,
    "sourcePageNumber" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApprovedTeachingMethod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubjectTerminology" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "expectedDefinition" TEXT NOT NULL,
    "usageNotes" TEXT,
    "origin" "EvidenceOrigin" NOT NULL DEFAULT 'EXPLICIT_SOURCE',
    "confirmedByKind" "ConfirmedByKind" NOT NULL DEFAULT 'NONE',
    "sourceResourceId" TEXT,
    "sourcePageNumber" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubjectTerminology_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarkingRubric" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "assessmentId" TEXT,
    "title" TEXT NOT NULL,
    "criteriaJson" JSONB NOT NULL DEFAULT '[]',
    "totalMarks" INTEGER,
    "origin" "EvidenceOrigin" NOT NULL DEFAULT 'EXPLICIT_SOURCE',
    "confirmedByKind" "ConfirmedByKind" NOT NULL DEFAULT 'NONE',
    "sourceResourceId" TEXT,
    "sourcePageNumber" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MarkingRubric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkedExample" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "resourceId" TEXT,
    "pageNumber" INTEGER,
    "topicName" TEXT NOT NULL,
    "problemStatement" TEXT NOT NULL,
    "workedStepsJson" JSONB NOT NULL DEFAULT '[]',
    "methodName" TEXT,
    "origin" "EvidenceOrigin" NOT NULL DEFAULT 'EXPLICIT_SOURCE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkedExample_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvidenceReference" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "origin" "EvidenceOrigin" NOT NULL DEFAULT 'EXPLICIT_SOURCE',
    "confidenceScore" DOUBLE PRECISION NOT NULL DEFAULT 0.9,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvidenceReference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnresolvedQuestion" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "assessmentId" TEXT,
    "sourceResourceId" TEXT,
    "sourcePageNumber" INTEGER,
    "category" TEXT NOT NULL,
    "questionText" TEXT NOT NULL,
    "conflictingOptionsJson" JSONB NOT NULL DEFAULT '[]',
    "status" "QuestionStatus" NOT NULL DEFAULT 'OPEN',
    "resolutionText" TEXT,
    "resolvedByKind" "ConfirmedByKind" NOT NULL DEFAULT 'NONE',
    "resolvedByAccountId" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UnresolvedQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CurriculumScopeVersion" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "assessmentId" TEXT,
    "versionNumber" INTEGER NOT NULL DEFAULT 1,
    "status" "ScopeStatus" NOT NULL DEFAULT 'DRAFT',
    "approvedObjectiveIdsJson" JSONB NOT NULL DEFAULT '[]',
    "approvedResourceIdsJson" JSONB NOT NULL DEFAULT '[]',
    "requiredMethodIdsJson" JSONB NOT NULL DEFAULT '[]',
    "requiredTerminologyIdsJson" JSONB NOT NULL DEFAULT '[]',
    "assessmentBoundariesJson" JSONB NOT NULL DEFAULT '{}',
    "excludedMaterialJson" JSONB NOT NULL DEFAULT '[]',
    "unresolvedQuestionIdsJson" JSONB NOT NULL DEFAULT '[]',
    "approvedByKind" "ConfirmedByKind" NOT NULL DEFAULT 'NONE',
    "approvedByAccountId" TEXT,
    "approvedAt" TIMESTAMP(3),
    "invalidatedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CurriculumScopeVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssessmentPlan" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "assessmentId" TEXT NOT NULL,
    "curriculumScopeVersionId" TEXT,
    "assessmentDate" TIMESTAMP(3) NOT NULL,
    "availableStudyDays" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "rationaleSummary" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssessmentPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssessmentPlanSession" (
    "id" TEXT NOT NULL,
    "assessmentPlanId" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "scheduledDate" TIMESTAMP(3) NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "sessionType" TEXT NOT NULL,
    "topicTitle" TEXT NOT NULL,
    "objectiveId" TEXT,
    "requiredMethodName" TEXT,
    "priorityRank" INTEGER NOT NULL,
    "priorityReason" TEXT NOT NULL,
    "estimatedMastery" DOUBLE PRECISION NOT NULL,
    "masteryKind" "MasteryEvidenceKind" NOT NULL DEFAULT 'ESTIMATED',
    "completed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "AssessmentPlanSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ResourcePage_resourceId_displayOrder_idx" ON "ResourcePage"("resourceId", "displayOrder");

-- CreateIndex
CREATE INDEX "ResourcePage_studentProfileId_idx" ON "ResourcePage"("studentProfileId");

-- CreateIndex
CREATE INDEX "ExtractedContent_resourcePageId_idx" ON "ExtractedContent"("resourcePageId");

-- CreateIndex
CREATE INDEX "ExtractedContent_studentProfileId_idx" ON "ExtractedContent"("studentProfileId");

-- CreateIndex
CREATE INDEX "ApprovedTeachingMethod_studentProfileId_subjectId_idx" ON "ApprovedTeachingMethod"("studentProfileId", "subjectId");

-- CreateIndex
CREATE INDEX "ApprovedTeachingMethod_sourceResourceId_idx" ON "ApprovedTeachingMethod"("sourceResourceId");

-- CreateIndex
CREATE INDEX "SubjectTerminology_studentProfileId_subjectId_idx" ON "SubjectTerminology"("studentProfileId", "subjectId");

-- CreateIndex
CREATE INDEX "SubjectTerminology_sourceResourceId_idx" ON "SubjectTerminology"("sourceResourceId");

-- CreateIndex
CREATE INDEX "MarkingRubric_studentProfileId_subjectId_idx" ON "MarkingRubric"("studentProfileId", "subjectId");

-- CreateIndex
CREATE INDEX "MarkingRubric_sourceResourceId_idx" ON "MarkingRubric"("sourceResourceId");

-- CreateIndex
CREATE INDEX "WorkedExample_studentProfileId_subjectId_idx" ON "WorkedExample"("studentProfileId", "subjectId");

-- CreateIndex
CREATE INDEX "WorkedExample_resourceId_idx" ON "WorkedExample"("resourceId");

-- CreateIndex
CREATE INDEX "EvidenceReference_studentProfileId_resourceId_idx" ON "EvidenceReference"("studentProfileId", "resourceId");

-- CreateIndex
CREATE INDEX "EvidenceReference_entityType_entityId_idx" ON "EvidenceReference"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "UnresolvedQuestion_studentProfileId_subjectId_status_idx" ON "UnresolvedQuestion"("studentProfileId", "subjectId", "status");

-- CreateIndex
CREATE INDEX "UnresolvedQuestion_sourceResourceId_idx" ON "UnresolvedQuestion"("sourceResourceId");

-- CreateIndex
CREATE INDEX "CurriculumScopeVersion_studentProfileId_subjectId_status_idx" ON "CurriculumScopeVersion"("studentProfileId", "subjectId", "status");

-- CreateIndex
CREATE INDEX "AssessmentPlan_studentProfileId_assessmentId_idx" ON "AssessmentPlan"("studentProfileId", "assessmentId");

-- CreateIndex
CREATE INDEX "AssessmentPlanSession_assessmentPlanId_scheduledDate_idx" ON "AssessmentPlanSession"("assessmentPlanId", "scheduledDate");

-- CreateIndex
CREATE INDEX "AssessmentPlanSession_studentProfileId_idx" ON "AssessmentPlanSession"("studentProfileId");

-- CreateIndex
CREATE INDEX "EducationalResource_assessmentId_idx" ON "EducationalResource"("assessmentId");

-- CreateIndex
CREATE INDEX "EducationalResource_processingStatus_idx" ON "EducationalResource"("processingStatus");

-- CreateIndex
CREATE INDEX "EducationalResource_studentProfileId_sha256Checksum_idx" ON "EducationalResource"("studentProfileId", "sha256Checksum");

-- AddForeignKey
ALTER TABLE "EducationalResource" ADD CONSTRAINT "EducationalResource_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "Assessment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourcePage" ADD CONSTRAINT "ResourcePage_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "EducationalResource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExtractedContent" ADD CONSTRAINT "ExtractedContent_resourcePageId_fkey" FOREIGN KEY ("resourcePageId") REFERENCES "ResourcePage"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkedExample" ADD CONSTRAINT "WorkedExample_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "EducationalResource"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceReference" ADD CONSTRAINT "EvidenceReference_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "EducationalResource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentPlan" ADD CONSTRAINT "AssessmentPlan_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES "Assessment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentPlanSession" ADD CONSTRAINT "AssessmentPlanSession_assessmentPlanId_fkey" FOREIGN KEY ("assessmentPlanId") REFERENCES "AssessmentPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
