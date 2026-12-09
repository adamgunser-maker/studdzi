-- CreateEnum
CREATE TYPE "MasteryLearningState" AS ENUM ('NOT_ASSESSED', 'INTRODUCED', 'DEVELOPING', 'DEMONSTRATED_WITH_ASSISTANCE', 'DEMONSTRATED_INDEPENDENTLY', 'RETAINED_OVER_TIME', 'REVIEW_RECOMMENDED');

-- AlterTable
ALTER TABLE "MasteryEstimate" ADD COLUMN     "assistedCorrectCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "independentCorrectCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lastRecalledAt" TIMESTAMP(3),
ADD COLUMN     "learningState" "MasteryLearningState" NOT NULL DEFAULT 'NOT_ASSESSED',
ADD COLUMN     "nextRetrievalDueAt" TIMESTAMP(3),
ADD COLUMN     "retentionUncertainty" DOUBLE PRECISION NOT NULL DEFAULT 0.2,
ADD COLUMN     "studentSelfConfidence" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "StrategyDecisionLog" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "objectiveId" TEXT,
    "studyRelayId" TEXT,
    "slmVersion" TEXT NOT NULL,
    "strategyKey" TEXT NOT NULL,
    "strategyVersion" TEXT NOT NULL,
    "rationale" TEXT NOT NULL,
    "decisionConfidence" DOUBLE PRECISION NOT NULL DEFAULT 0.75,
    "wasExploratory" BOOLEAN NOT NULL DEFAULT false,
    "inputFeaturesJson" JSONB NOT NULL DEFAULT '{}',
    "outcomeImproved" BOOLEAN,
    "observedPostScore" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StrategyDecisionLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudyRelay" (
    "id" TEXT NOT NULL,
    "studentProfileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "objectiveId" TEXT,
    "studySessionId" TEXT,
    "relayNumber" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "goalSummary" TEXT NOT NULL,
    "targetDurationMinutes" INTEGER NOT NULL DEFAULT 15,
    "initialLearningState" TEXT NOT NULL DEFAULT 'NOT_ASSESSED',
    "resultingLearningState" TEXT NOT NULL DEFAULT 'DEVELOPING',
    "independentCorrectCount" INTEGER NOT NULL DEFAULT 0,
    "assistedCorrectCount" INTEGER NOT NULL DEFAULT 0,
    "hintsUsedCount" INTEGER NOT NULL DEFAULT 0,
    "misconceptionsJson" JSONB NOT NULL DEFAULT '[]',
    "strategiesAttemptedJson" JSONB NOT NULL DEFAULT '[]',
    "studentFeedbackJson" JSONB NOT NULL DEFAULT '{}',
    "reviewJson" JSONB NOT NULL DEFAULT '{}',
    "recommendedNextRelay" TEXT,
    "scheduledRetrievalAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "StudyRelay_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StrategyDecisionLog_studentProfileId_createdAt_idx" ON "StrategyDecisionLog"("studentProfileId", "createdAt");

-- CreateIndex
CREATE INDEX "StrategyDecisionLog_subjectId_objectiveId_idx" ON "StrategyDecisionLog"("subjectId", "objectiveId");

-- CreateIndex
CREATE INDEX "StudyRelay_studentProfileId_createdAt_idx" ON "StudyRelay"("studentProfileId", "createdAt");

-- CreateIndex
CREATE INDEX "StudyRelay_subjectId_objectiveId_idx" ON "StudyRelay"("subjectId", "objectiveId");

-- ============================================================================
-- Phase 4A: Vault 1 RLS for StrategyDecisionLog & StudyRelay +
-- Dedicated Least-Privilege Roles for Audit Writing & Auth Lookups
-- (Preserves default table ownership; all roles are NOBYPASSRLS)
-- ============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'studdzi_audit_writer') THEN
    CREATE ROLE studdzi_audit_writer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'studdzi_auth_reader') THEN
    CREATE ROLE studdzi_auth_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO studdzi_audit_writer, studdzi_auth_reader;

-- Audit writer: strictly INSERT-only on AuditEvent (no SELECT/UPDATE/DELETE)
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM studdzi_audit_writer;
GRANT INSERT ON TABLE "AuditEvent" TO studdzi_audit_writer;

-- Auth reader: strictly SELECT-only on Account, StudentProfile, GuardianRelationship
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM studdzi_auth_reader;
GRANT SELECT ON TABLE "Account", "StudentProfile", "GuardianRelationship" TO studdzi_auth_reader;

-- Vault 3 role: grant governance/evaluation access to Phase 3B Vault 3 tables
GRANT SELECT, INSERT, UPDATE ON TABLE "AiEvaluationGateControl", "AiSpendingLedgerEntry", "AiEvaluationRun" TO studdzi_vault3_ip;

-- Vault 1 runtime role: CRUD + RLS on StrategyDecisionLog and StudyRelay
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "StrategyDecisionLog", "StudyRelay" TO studdzi_vault1_runtime;

ALTER TABLE "StrategyDecisionLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StudyRelay" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS vault1_rls_strategy_decision_log ON "StrategyDecisionLog";
CREATE POLICY vault1_rls_strategy_decision_log ON "StrategyDecisionLog"
  FOR ALL TO studdzi_vault1_runtime
  USING ("studentProfileId" = current_setting('app.current_student_profile_id', true))
  WITH CHECK ("studentProfileId" = current_setting('app.current_student_profile_id', true));

DROP POLICY IF EXISTS vault1_rls_study_relay ON "StudyRelay";
CREATE POLICY vault1_rls_study_relay ON "StudyRelay"
  FOR ALL TO studdzi_vault1_runtime
  USING ("studentProfileId" = current_setting('app.current_student_profile_id', true))
  WITH CHECK ("studentProfileId" = current_setting('app.current_student_profile_id', true));
