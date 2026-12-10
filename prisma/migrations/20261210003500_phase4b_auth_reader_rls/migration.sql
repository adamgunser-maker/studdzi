-- Phase 4B: Narrow SELECT-only RLS policy for studdzi_auth_reader on StudentProfile
-- Allows session resolution (`Account` -> `studentProfile.id`) under least-privilege
-- `studdzi_auth_reader` while preserving strict Vault 1 tenant RLS for `studdzi_vault1_runtime`.
CREATE POLICY "studdzi_auth_reader_select_student_profile"
  ON "StudentProfile"
  FOR SELECT
  TO studdzi_auth_reader
  USING (true);
