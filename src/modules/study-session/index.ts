import {
  AuditOutcome,
  StudySessionStatus,
  VaultBoundary,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  assertCanAccessStudent,
  logAuditEvent,
} from "@/lib/auth/authorization";
import { AuthorizationError, type AuthSession } from "@/lib/auth/types";
import { aiProvider } from "@/lib/ai/deterministic-mock-provider";
import {
  evaluateStudentInput,
  evaluateTutorOutput,
} from "@/modules/safety-engine";
import { listActiveTeachingStrategies } from "@/modules/teaching-intelligence";
import { studdziLearningModel } from "@/modules/slm";

export async function runDeterministicStudyTurn(
  session: AuthSession,
  input: {
    studentProfileId: string;
    subjectId: string;
    objectiveId?: string;
    message: string;
  }
) {
  await assertCanAccessStudent(
    session,
    input.studentProfileId,
    "SUBMIT_STUDY_TURN"
  );

  const profile = await prisma.studentProfile.findUnique({
    where: { id: input.studentProfileId },
  });
  if (!profile) {
    throw new AuthorizationError("Student profile not found.", 404, "NOT_FOUND");
  }

  const subject = await prisma.subject.findFirst({
    where: { id: input.subjectId, studentProfileId: input.studentProfileId },
    include: {
      objectives: { where: { isActive: true }, orderBy: { code: "asc" } },
    },
  });
  if (!subject) {
    throw new AuthorizationError(
      "Subject not found in authorised student scope.",
      404,
      "NOT_FOUND"
    );
  }

  const objective =
    (input.objectiveId
      ? subject.objectives.find((o) => o.id === input.objectiveId)
      : subject.objectives[0]) ?? subject.objectives[0];

  const objectiveTitle = objective?.title ?? subject.name;
  const approvedMethods = Array.isArray(objective?.approvedMethods)
    ? (objective?.approvedMethods as string[])
    : ["Curriculum-approved step-by-step reasoning"];

  // 1. Independent Safety Engine input check (runs before SLM or AI provider)
  const inputSafety = evaluateStudentInput({
    message: input.message,
    educationalStage: profile.educationalStage,
    subjectName: subject.name,
    curriculumFramework: subject.curriculumFramework,
  });

  if (!inputSafety.allowed) {
    const pausedSession = await prisma.studySession.create({
      data: {
        studentProfileId: profile.id,
        subjectId: subject.id,
        objectiveId: objective?.id ?? null,
        status: StudySessionStatus.SAFETY_PAUSED,
        selectedStrategyKey: "safety-boundary-hold",
        aiProviderId: aiProvider.providerId,
        safetyChecksPassed: false,
        safetyFlagsCount: 1,
        turnCount: 1,
        summaryJson: {
          safetyStatus: inputSafety.status,
          ruleIdsTriggered: inputSafety.ruleIdsTriggered,
        } as Prisma.InputJsonValue,
      },
    });

    await logAuditEvent({
      actorAccountId: session.accountId,
      actorRole: session.role,
      targetStudentId: profile.id,
      vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
      action: `STUDY_TURN_${inputSafety.status}`,
      resourceType: "StudySession",
      resourceId: pausedSession.id,
      outcome: AuditOutcome.SAFETY_BLOCKED,
      reason: `Safety Engine triggered ${inputSafety.ruleIdsTriggered.join(", ")}`,
      metadata: {
        requiresSafeguardingReview: inputSafety.requiresSafeguardingReview,
      },
    });

    return {
      blocked: true,
      safety: inputSafety,
      slmDecision: null,
      tutorResponse: null,
      sessionId: pausedSession.id,
    };
  }

  // 2. Fetch Vault 3 teaching strategies & run PII-free SLM strategy selector
  const mastery = objective
    ? await prisma.masteryEstimate.findUnique({
        where: {
          studentProfileId_objectiveId: {
            studentProfileId: profile.id,
            objectiveId: objective.id,
          },
        },
      })
    : null;

  const activeStrategies = await listActiveTeachingStrategies(
    profile.educationalStage
  );
  const misconceptionCount = Array.isArray(mastery?.misconceptionNotes)
    ? (mastery?.misconceptionNotes as unknown[]).length
    : 0;

  const slmDecision = studdziLearningModel.selectStrategy({
    educationalStage: profile.educationalStage,
    masteryLevel: mastery?.masteryLevel ?? 0.45,
    misconceptionCount,
    sessionTurnIndex: 1,
    availableStrategyKeys: activeStrategies.map((s) => s.key),
  });

  const chosenStrategy = activeStrategies.find(
    (s) => s.key === slmDecision.selectedStrategyKey
  );

  // 3. Call provider-independent Deterministic Mock AI Provider
  const tutorResponse = await aiProvider.generateCurriculumResponse({
    educationalStage: profile.educationalStage,
    curriculumFramework: subject.curriculumFramework,
    subjectName: subject.name,
    objectiveTitle,
    approvedMethods,
    selectedStrategyKey: slmDecision.selectedStrategyKey,
    selectedStrategyName: chosenStrategy?.name ?? slmDecision.selectedStrategyKey,
    studentMessage: input.message,
  });

  // 4. Independent Safety Engine output check
  const outputSafety = evaluateTutorOutput(tutorResponse.responseText);
  if (!outputSafety.allowed) {
    await logAuditEvent({
      actorAccountId: session.accountId,
      actorRole: session.role,
      targetStudentId: profile.id,
      vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
      action: "STUDY_TURN_OUTPUT_BLOCKED",
      resourceType: "StudySession",
      outcome: AuditOutcome.SAFETY_BLOCKED,
      reason: `Output blocked by ${outputSafety.ruleIdsTriggered.join(", ")}`,
    });
    return {
      blocked: true,
      safety: outputSafety,
      slmDecision,
      tutorResponse: null,
      sessionId: null,
    };
  }

  // 5. Persist minimal session summary (no raw chat stored in Vault 2/3)
  const createdSession = await prisma.studySession.create({
    data: {
      studentProfileId: profile.id,
      subjectId: subject.id,
      objectiveId: objective?.id ?? null,
      status: StudySessionStatus.ACTIVE,
      selectedStrategyKey: slmDecision.selectedStrategyKey,
      aiProviderId: tutorResponse.providerId,
      safetyChecksPassed: true,
      safetyFlagsCount: 0,
      turnCount: 1,
      summaryJson: {
        modelVersion: slmDecision.modelVersion,
        strategyApplied: slmDecision.selectedStrategyKey,
        curriculumAlignment: tutorResponse.curriculumAlignmentNote,
      } as Prisma.InputJsonValue,
    },
  });

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetStudentId: profile.id,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action: "STUDY_TURN_COMPLETED_DETERMINISTIC",
    resourceType: "StudySession",
    resourceId: createdSession.id,
    outcome: AuditOutcome.ALLOWED,
    metadata: {
      strategyKey: slmDecision.selectedStrategyKey,
      aiProviderId: tutorResponse.providerId,
    },
  });

  return {
    blocked: false,
    safety: inputSafety,
    slmDecision,
    tutorResponse,
    sessionId: createdSession.id,
  };
}
