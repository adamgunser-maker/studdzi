-- Phase 6C.2: Vault 1 Persistent Conversations & PostgreSQL Progressive Hint State
-- Strictly isolated under Vault 1 Row-Level Security (studdzi_vault1_runtime).

CREATE TABLE "TutorConversation" (
  "id" TEXT NOT NULL,
  "studentProfileId" TEXT NOT NULL,
  "subjectKey" TEXT NOT NULL,
  "subjectId" TEXT,
  "objectiveId" TEXT,
  "relayId" TEXT,
  "title" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "internalStage" TEXT NOT NULL DEFAULT 'understand',
  "currentQuestionId" TEXT NOT NULL DEFAULT 'maths-3-8-decimal-pct',
  "exerciseIndex" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "TutorConversation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TutorConversation_studentProfileId_fkey"
    FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "TutorConversation_studentProfileId_subjectKey_status_idx"
  ON "TutorConversation"("studentProfileId", "subjectKey", "status");
CREATE INDEX "TutorConversation_studentProfileId_updatedAt_idx"
  ON "TutorConversation"("studentProfileId", "updatedAt");

CREATE TABLE "TutorMessage" (
  "id" TEXT NOT NULL,
  "conversationId" TEXT NOT NULL,
  "studentProfileId" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "attachmentName" TEXT,
  "attachmentKind" TEXT,
  "attachmentPreviewDataUrl" TEXT,
  "embeddedToolJson" JSONB,
  "characterState" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TutorMessage_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TutorMessage_conversationId_fkey"
    FOREIGN KEY ("conversationId") REFERENCES "TutorConversation"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "TutorMessage_conversationId_createdAt_idx"
  ON "TutorMessage"("conversationId", "createdAt");
CREATE INDEX "TutorMessage_studentProfileId_createdAt_idx"
  ON "TutorMessage"("studentProfileId", "createdAt");

CREATE TABLE "ProgressiveHintState" (
  "id" TEXT NOT NULL,
  "studentProfileId" TEXT NOT NULL,
  "questionId" TEXT NOT NULL,
  "hintTierDelivered" INTEGER NOT NULL DEFAULT 0,
  "engagementCountSinceLastHint" INTEGER NOT NULL DEFAULT 0,
  "totalHintsDelivered" INTEGER NOT NULL DEFAULT 0,
  "assistanceLevel" TEXT NOT NULL DEFAULT 'NONE',
  "lastEngagementModality" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProgressiveHintState_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ProgressiveHintState_studentProfileId_fkey"
    FOREIGN KEY ("studentProfileId") REFERENCES "StudentProfile"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ProgressiveHintState_studentProfileId_questionId_key"
  ON "ProgressiveHintState"("studentProfileId", "questionId");
CREATE INDEX "ProgressiveHintState_studentProfileId_idx"
  ON "ProgressiveHintState"("studentProfileId");

-- Vault 1 Role Grants & Row-Level Security
GRANT SELECT, INSERT, UPDATE, DELETE ON
  "TutorConversation",
  "TutorMessage",
  "ProgressiveHintState"
TO studdzi_vault1_runtime;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'TutorConversation',
    'TutorMessage',
    'ProgressiveHintState'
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
