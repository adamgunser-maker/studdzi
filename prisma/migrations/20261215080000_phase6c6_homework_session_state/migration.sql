-- Phase 6C.6: Persist extracted homework material and autonomous homework session state in Vault 1
ALTER TABLE "TutorConversation"
  ADD COLUMN IF NOT EXISTS "extractedHomeworkText" TEXT,
  ADD COLUMN IF NOT EXISTS "homeworkSessionJson" JSONB;
