-- Studdzi Phase 2 — Three-Vault Least-Privilege Roles & Row-Level Security
-- Keeps all table ownership with the default owner (never ALTER ... OWNER TO).
-- Note: Replit Publish does not automatically carry custom roles/grants to
-- Replit-managed production; external/production PostgreSQL must run this migration.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'studdzi_vault1_runtime') THEN
    CREATE ROLE studdzi_vault1_runtime NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'studdzi_vault2_research') THEN
    CREATE ROLE studdzi_vault2_research NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'studdzi_vault3_ip') THEN
    CREATE ROLE studdzi_vault3_ip NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END
$$;

-- Revoke broad default privileges from our restricted roles
REVOKE ALL ON SCHEMA public FROM studdzi_vault1_runtime, studdzi_vault2_research, studdzi_vault3_ip;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM studdzi_vault1_runtime, studdzi_vault2_research, studdzi_vault3_ip;

GRANT USAGE ON SCHEMA public TO studdzi_vault1_runtime, studdzi_vault2_research, studdzi_vault3_ip;

-- ============================================================================
-- VAULT 1 RUNTIME ROLE: Private student & Classroom Intelligence tables ONLY
-- (plus read-only SELECT on Vault 3 strategies/models; ZERO access to Vault 2)
-- ============================================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  "Account",
  "StudentProfile",
  "GuardianRelationship",
  "Subject",
  "CurriculumObjective",
  "EducationalResource",
  "ResourcePage",
  "ExtractedContent",
  "TeacherInstruction",
  "Assessment",
  "StudySession",
  "LearningOutcome",
  "MasteryEstimate",
  "ConsentRecord",
  "ResearchEligibility",
  "DataGovernanceRequest",
  "AuditEvent",
  "ApprovedTeachingMethod",
  "SubjectTerminology",
  "MarkingRubric",
  "WorkedExample",
  "EvidenceReference",
  "UnresolvedQuestion",
  "CurriculumScopeVersion",
  "AssessmentPlan",
  "AssessmentPlanSession"
TO studdzi_vault1_runtime;

GRANT SELECT ON TABLE "TeachingStrategy", "ModelVersionMetadata" TO studdzi_vault1_runtime;

-- ============================================================================
-- VAULT 2 RESEARCH ROLE: Read-only SELECT on MinimisedResearchOutcome ONLY
-- (INSERT/UPDATE/DELETE intentionally omitted while research ingestion is disabled)
-- ============================================================================
GRANT SELECT ON TABLE "MinimisedResearchOutcome" TO studdzi_vault2_research;

-- ============================================================================
-- VAULT 3 PROPRIETARY IP ROLE: TeachingStrategy & ModelVersionMetadata ONLY
-- (ZERO privileges on Vault 1 PII or Vault 2 research tables)
-- ============================================================================
GRANT SELECT, INSERT, UPDATE ON TABLE "TeachingStrategy", "ModelVersionMetadata" TO studdzi_vault3_ip;

-- ============================================================================
-- ROW-LEVEL SECURITY (RLS) ON VAULT 1 STUDENT-SCOPED TABLES
-- Enforced for studdzi_vault1_runtime via session GUC app.current_student_profile_id
-- ============================================================================
ALTER TABLE "StudentProfile" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS vault1_student_profile_isolation ON "StudentProfile";
CREATE POLICY vault1_student_profile_isolation ON "StudentProfile"
  FOR ALL
  TO studdzi_vault1_runtime
  USING (
    "id" = current_setting('app.current_student_profile_id', true)
    OR current_setting('app.bypass_student_rls', true) = 'true'
  )
  WITH CHECK (
    "id" = current_setting('app.current_student_profile_id', true)
    OR current_setting('app.bypass_student_rls', true) = 'true'
  );

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'EducationalResource',
    'ResourcePage',
    'ExtractedContent',
    'Assessment',
    'StudySession',
    'LearningOutcome',
    'MasteryEstimate',
    'ApprovedTeachingMethod',
    'SubjectTerminology',
    'MarkingRubric',
    'WorkedExample',
    'EvidenceReference',
    'UnresolvedQuestion',
    'CurriculumScopeVersion',
    'AssessmentPlan',
    'AssessmentPlanSession'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS vault1_student_isolation ON %I;', tbl);
    EXECUTE format(
      'CREATE POLICY vault1_student_isolation ON %I FOR ALL TO studdzi_vault1_runtime USING ("studentProfileId" = current_setting(''app.current_student_profile_id'', true) OR current_setting(''app.bypass_student_rls'', true) = ''true'') WITH CHECK ("studentProfileId" = current_setting(''app.current_student_profile_id'', true) OR current_setting(''app.bypass_student_rls'', true) = ''true'');',
      tbl
    );
  END LOOP;
END
$$;
