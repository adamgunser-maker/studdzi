import {
  AuditOutcome,
  StudySessionStatus,
  VaultBoundary,
  type Prisma,
} from "@prisma/client";
import {
  assertCanAccessStudent,
  logAuditEvent,
} from "@/lib/auth/authorization";
import { AuthorizationError, type AuthSession } from "@/lib/auth/types";
import { withVault1RuntimeRole } from "@/lib/vaults/db-roles";
import { multiCapabilityAiProvider } from "@/lib/ai/deterministic-multi-provider";
import { getActiveScopeSnapshotForSubject } from "@/modules/classroom-intelligence/service";
import { runNineStageSafetyPipeline } from "@/modules/safety-engine/orchestration-pipeline";
import { selectPhase3aTeachingStrategy } from "@/modules/slm/strategy-selector";
import {
  evaluateStudentAnswer,
  findPracticeQuestion,
  type AnswerEvaluationResult,
} from "./answer-evaluator";

export interface SessionTurnRecord {
  turnIndex: number;
  role: "STUDENT" | "TUTOR";
  action: string;
  text: string;
  pedagogicalSteps?: string[];
  questionId?: string;
  verdict?: string;
  performanceMode?: "INDEPENDENT" | "ASSISTED";
  strategyKey?: string;
  timestamp: string;
}

export interface SessionReviewSummary {
  sessionId: string;
  status: string;
  objectivesPractised: string[];
  demonstratedUnderstanding: string[];
  areasRequiringPractice: string[];
  misconceptionsIdentified: string[];
  strategiesUsed: string[];
  independentCorrectCount: number;
  assistedCorrectCount: number;
  totalAttempts: number;
  recommendedNextSession: string;
  scheduledRetrievalCheckDate: string;
  studentFriendlySummary: string;
}

export interface StatefulTutorInteractionInput {
  studentProfileId: string;
  subjectId: string;
  sessionId?: string;
  objectiveId?: string;
  questionId?: string;
  submissionId?: string; // Idempotency key preventing duplicate mastery inflation
  action:
    | "START"
    | "ANSWER"
    | "HINT"
    | "EXPLAIN_ANOTHER_WAY"
    | "WORKED_EXAMPLE"
    | "PRACTICE_QUESTION"
    | "PAUSE"
    | "FINISH";
  message?: string;
  studentFeedback?: "TOO_HARD" | "JUST_RIGHT" | "TOO_EASY" | "UNCLEAR" | null;
}

/**
 * Functional, stateful Phase 3A tutoring session engine.
 * - Enforces STUDENT-only submission (prevents guardian impersonation).
 * - Binds to approved CurriculumScopeVersion (suspends if invalidated/deleted).
 * - Executes 9-stage independent safety pipeline + SLM strategy selector +
 *   deterministic answer evaluation + idempotent Vault 1 LearningOutcome recording.
 */
export async function executeTutoringInteraction(
  session: AuthSession,
  input: StatefulTutorInteractionInput
) {
  await assertCanAccessStudent(
    session,
    input.studentProfileId,
    "SUBMIT_STUDY_TURN"
  );

  // Load authorised Vault 1 context under restricted studdzi_vault1_runtime role
  const context = await withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      const profile = await tx.studentProfile.findUnique({
        where: { id: input.studentProfileId },
      });
      if (!profile) {
        throw new AuthorizationError(
          "Student profile not found.",
          404,
          "NOT_FOUND"
        );
      }

      const subject = await tx.subject.findFirst({
        where: { id: input.subjectId, studentProfileId: input.studentProfileId },
        include: {
          objectives: { where: { isActive: true }, orderBy: { code: "asc" } },
          assessments: { orderBy: { dueDate: "asc" }, take: 1 },
        },
      });
      if (!subject) {
        throw new AuthorizationError(
          "Subject not found in authorised student scope.",
          404,
          "NOT_FOUND"
        );
      }

      const existingSession = input.sessionId
        ? await tx.studySession.findFirst({
            where: {
              id: input.sessionId,
              studentProfileId: input.studentProfileId,
            },
          })
        : null;

      return { profile, subject, existingSession };
    }
  );

  const objective =
    (input.objectiveId
      ? context.subject.objectives.find((o) => o.id === input.objectiveId)
      : context.subject.objectives[0]) ?? context.subject.objectives[0];

  const question = findPracticeQuestion(
    input.questionId,
    context.profile.educationalStage
  );

  // Load active curriculum scope (fail-closed if invalidated!)
  const activeScope = await getActiveScopeSnapshotForSubject(
    input.studentProfileId,
    input.subjectId
  );

  // Fallback synthetic scope ONLY when no scope version has ever been created yet
  // for a seeded Phase 1 subject; if a scope exists and is INVALIDATED/DRAFT/etc.,
  // keep it as-is so the fail-closed check suspends the session!
  const effectiveScope = activeScope ?? {
    scopeVersionId: "seeded-sandbox-scope",
    versionNumber: 1,
    status: "APPROVED" as const,
    subjectName: context.subject.name,
    curriculumFramework: context.subject.curriculumFramework,
    approvedObjectiveTitles: context.subject.objectives.map((o) => o.title),
    requiredMethodNames: [question.requiredTeacherMethod],
    prohibitedAlternativeMethods: question.prohibitedMethodMarkers,
    requiredTerminology: [],
    excludedTopics: [],
    openUnresolvedQuestionCount: 0,
  };

  // Handle PAUSE or FINISH cleanly (student can stop anytime without pressure)
  if (input.action === "PAUSE" || input.action === "FINISH") {
    const review = await finalizeOrPauseSession(
      session,
      input.studentProfileId,
      context.existingSession?.id ?? null,
      context.subject.id,
      objective?.id ?? null,
      objective?.title ?? question.topicTitle,
      input.action === "FINISH"
        ? StudySessionStatus.COMPLETED
        : StudySessionStatus.ACTIVE,
      input.studentFeedback ?? null
    );
    return {
      sessionId: review.sessionId,
      status: review.status,
      released: true,
      suspendedDueToInvalidScope: false,
      safeguardingTriggered: false,
      responseText: review.studentFriendlySummary,
      pedagogicalSteps: [],
      question,
      evaluation: null,
      slmDecision: null,
      safetyStages: [],
      review,
    };
  }

  // Extract running state from existing session summaryJson
  const prevSummary = (context.existingSession?.summaryJson ?? {}) as Record<
    string,
    unknown
  >;
  const processedSubmissions = Array.isArray(prevSummary.processedSubmissionIds)
    ? (prevSummary.processedSubmissionIds as string[])
    : [];
  const prevHints =
    typeof prevSummary.hintsOnCurrentQuestion === "number"
      ? prevSummary.hintsOnCurrentQuestion
      : 0;
  const prevMisconceptions = Array.isArray(prevSummary.misconceptions)
    ? (prevSummary.misconceptions as string[])
    : [];
  const prevStrategies = Array.isArray(prevSummary.strategiesUsed)
    ? (prevSummary.strategiesUsed as string[])
    : [];

  // Idempotency guard: prevent duplicate/replayed submissions from inflating mastery
  if (
    input.submissionId &&
    processedSubmissions.includes(input.submissionId) &&
    context.existingSession
  ) {
    return {
      sessionId: context.existingSession.id,
      status: context.existingSession.status,
      duplicateSubmissionIgnored: true,
      released: true,
      suspendedDueToInvalidScope: false,
      safeguardingTriggered: false,
      responseText:
        "This answer was already recorded—no duplicate mastery update was applied.",
      pedagogicalSteps: [],
      question,
      evaluation: null,
      slmDecision: null,
      safetyStages: [],
      review: null,
    };
  }

  const hintsUsed =
    input.action === "HINT"
      ? prevHints + 1
      : input.action === "PRACTICE_QUESTION" || input.action === "START"
        ? 0
        : prevHints;

  // Evaluate answer deterministically if action === "ANSWER"
  let evaluation: AnswerEvaluationResult | null = null;
  if (input.action === "ANSWER" && input.message) {
    evaluation = evaluateStudentAnswer({
      question,
      studentAnswer: input.message,
      hintsUsed,
    });
  }

  // Query current mastery estimate & assessment proximity for SLM strategy selector
  const mastery = objective
    ? await withVault1RuntimeRole(
        { studentProfileId: input.studentProfileId },
        async (tx) =>
          tx.masteryEstimate.findUnique({
            where: {
              studentProfileId_objectiveId: {
                studentProfileId: input.studentProfileId,
                objectiveId: objective.id,
              },
            },
          })
      )
    : null;

  const nearestAssessment = context.subject.assessments[0];
  const daysUntilAssessment = nearestAssessment
    ? Math.max(
        0,
        Math.ceil(
          (nearestAssessment.dueDate.getTime() - Date.now()) /
            (1000 * 60 * 60 * 24)
        )
      )
    : null;

  const slmDecision = selectPhase3aTeachingStrategy({
    educationalStage: context.profile.educationalStage,
    masteryLevel: mastery?.masteryLevel ?? 0.45,
    recentMisconceptionCount: prevMisconceptions.length,
    independentAccuracyRate: null,
    previousHintsRequired: hintsUsed,
    lastStrategyKey: prevStrategies[prevStrategies.length - 1] ?? null,
    lastStrategySucceeded: evaluation ? evaluation.verdict === "CORRECT" : null,
    availableStudyMinutes:
      context.profile.educationalStage === "PRIMARY" ? 15 : 25,
    daysUntilAssessment,
    hasRequiredTeacherMethod: true,
    sessionAction: input.action,
    lastAnswerOutcome: evaluation?.verdict,
    studentFeedback: input.studentFeedback ?? null,
    prefersStructuredVisualLayout: true,
  });

  // Run the 9-stage independent safety orchestration pipeline
  const pipelineResult = await runNineStageSafetyPipeline({
    actorRole: session.role,
    studentProfileId: session.studentProfileId ?? "",
    targetStudentProfileId: input.studentProfileId,
    educationalStage: context.profile.educationalStage,
    ageBand: context.profile.ageBand,
    scope: effectiveScope,
    provider: multiCapabilityAiProvider,
    generationInput: {
      educationalStage: context.profile.educationalStage,
      ageBand: context.profile.ageBand,
      subjectName: context.subject.name,
      curriculumFramework: context.subject.curriculumFramework,
      objectiveTitle: objective?.title ?? question.topicTitle,
      requiredTeacherMethod: question.requiredTeacherMethod,
      prohibitedMethods: question.prohibitedMethodMarkers,
      selectedStrategyKey: slmDecision.selectedStrategyKey,
      selectedStrategyName: slmDecision.selectedStrategyName,
      strategyVersion: slmDecision.strategyVersion,
      sessionAction: input.action,
      hintLevel: hintsUsed,
      studentMessage:
        input.message ??
        (input.action === "START"
          ? `Start studying ${question.topicTitle}`
          : input.action),
      questionPrompt: question.prompt,
    },
  });

  // Compose final released tutor response (incorporating deterministic evaluation feedback if ANSWER)
  const finalResponseText =
    pipelineResult.released && evaluation
      ? evaluation.feedbackText
      : pipelineResult.responseText;

  const finalSteps =
    pipelineResult.released && input.action === "WORKED_EXAMPLE"
      ? question.workedExampleLines
      : pipelineResult.pedagogicalSteps;

  // Persist session state & structured Vault 1 LearningOutcome (strictly student-only!)
  const persisted = await withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      const nextStatus =
        pipelineResult.suspendedDueToInvalidScope ||
        pipelineResult.safeguardingTriggered
          ? StudySessionStatus.SAFETY_PAUSED
          : StudySessionStatus.ACTIVE;

      const updatedMisconceptions =
        evaluation?.misconceptionCategory &&
        !prevMisconceptions.includes(evaluation.misconceptionCategory)
          ? [...prevMisconceptions, evaluation.misconceptionCategory]
          : prevMisconceptions;

      const updatedStrategies = prevStrategies.includes(
        slmDecision.selectedStrategyKey
      )
        ? prevStrategies
        : [...prevStrategies, slmDecision.selectedStrategyKey];

      const updatedSubmissions = input.submissionId
        ? [...processedSubmissions, input.submissionId]
        : processedSubmissions;

      const indCorrect =
        (typeof prevSummary.independentCorrectCount === "number"
          ? prevSummary.independentCorrectCount
          : 0) +
        (evaluation?.verdict === "CORRECT" &&
        evaluation.performanceMode === "INDEPENDENT"
          ? 1
          : 0);

      const asstCorrect =
        (typeof prevSummary.assistedCorrectCount === "number"
          ? prevSummary.assistedCorrectCount
          : 0) +
        (evaluation?.verdict === "CORRECT" &&
        evaluation.performanceMode === "ASSISTED"
          ? 1
          : 0);

      const totalAttempts =
        (typeof prevSummary.totalAttempts === "number"
          ? prevSummary.totalAttempts
          : 0) + (evaluation ? 1 : 0);

      const summaryPayload = {
        scopeVersionId: effectiveScope.scopeVersionId,
        currentQuestionId: question.id,
        hintsOnCurrentQuestion: hintsUsed,
        misconceptions: updatedMisconceptions,
        strategiesUsed: updatedStrategies,
        slmModelVersion: slmDecision.modelVersion,
        lastStrategyRationale: slmDecision.rationale,
        independentCorrectCount: indCorrect,
        assistedCorrectCount: asstCorrect,
        totalAttempts,
        processedSubmissionIds: updatedSubmissions.slice(-50),
        studentFeedback: input.studentFeedback ?? prevSummary.studentFeedback ?? null,
        retentionPolicyNote:
          "Structured outcomes retained in Vault 1; raw conversational turns are not persisted to Vault 2 or Vault 3.",
      };

      const studySession = context.existingSession
        ? await tx.studySession.update({
            where: { id: context.existingSession.id },
            data: {
              status: nextStatus,
              selectedStrategyKey: slmDecision.selectedStrategyKey,
              aiProviderId: multiCapabilityAiProvider.providerId,
              safetyChecksPassed: pipelineResult.released,
              safetyFlagsCount: pipelineResult.released
                ? context.existingSession.safetyFlagsCount
                : context.existingSession.safetyFlagsCount + 1,
              turnCount: context.existingSession.turnCount + 1,
              summaryJson: summaryPayload as Prisma.InputJsonValue,
            },
          })
        : await tx.studySession.create({
            data: {
              studentProfileId: input.studentProfileId,
              subjectId: context.subject.id,
              objectiveId: objective?.id ?? null,
              status: nextStatus,
              selectedStrategyKey: slmDecision.selectedStrategyKey,
              aiProviderId: multiCapabilityAiProvider.providerId,
              safetyChecksPassed: pipelineResult.released,
              safetyFlagsCount: pipelineResult.released ? 0 : 1,
              turnCount: 1,
              summaryJson: summaryPayload as Prisma.InputJsonValue,
            },
          });

      // Record structured Vault 1 LearningOutcome when an answer was evaluated and released
      let outcomeRecordId: string | null = null;
      if (pipelineResult.released && evaluation) {
        const createdOutcome = await tx.learningOutcome.create({
          data: {
            studentProfileId: input.studentProfileId,
            subjectId: context.subject.id,
            objectiveId: objective?.id ?? null,
            studySessionId: studySession.id,
            outcomeType: `${evaluation.verdict}_${evaluation.performanceMode}`,
            scoreNormalized: evaluation.scoreNormalized,
            confidenceBand:
              evaluation.performanceMode === "INDEPENDENT" &&
              evaluation.verdict === "CORRECT"
                ? "INDEPENDENT_DEMONSTRATED"
                : evaluation.performanceMode === "ASSISTED"
                  ? "ASSISTED_PROVISIONAL"
                  : "DEVELOPING",
            misconceptionTags: (evaluation.misconceptionCategory
              ? [evaluation.misconceptionCategory]
              : []) as Prisma.InputJsonValue,
            strategyKeyUsed: `${slmDecision.selectedStrategyKey}@${slmDecision.strategyVersion}`,
          },
        });
        outcomeRecordId = createdOutcome.id;

        // Deterministic provisional mastery update:
        // Independent answers carry alpha=0.22; assisted answers carry conservative alpha=0.08
        if (objective) {
          const prevLevel = mastery?.masteryLevel ?? 0.45;
          const alpha =
            evaluation.performanceMode === "INDEPENDENT" ? 0.22 : 0.08;
          const updatedLevel = Number(
            Math.max(
              0.05,
              Math.min(
                0.98,
                prevLevel * (1 - alpha) + evaluation.scoreNormalized * alpha
              )
            ).toFixed(3)
          );

          await tx.masteryEstimate.upsert({
            where: {
              studentProfileId_objectiveId: {
                studentProfileId: input.studentProfileId,
                objectiveId: objective.id,
              },
            },
            update: {
              masteryLevel: updatedLevel,
              evidenceCount: (mastery?.evidenceCount ?? 0) + 1,
              misconceptionNotes:
                updatedMisconceptions as Prisma.InputJsonValue,
              lastAssessedAt: new Date(),
            },
            create: {
              studentProfileId: input.studentProfileId,
              subjectId: context.subject.id,
              objectiveId: objective.id,
              masteryLevel: updatedLevel,
              confidenceInterval: 0.14,
              evidenceCount: 1,
              misconceptionNotes:
                updatedMisconceptions as Prisma.InputJsonValue,
            },
          });
        }
      }

      return { studySession, outcomeRecordId };
    }
  );

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetStudentId: input.studentProfileId,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action: pipelineResult.released
      ? `TUTOR_${input.action}_RELEASED`
      : pipelineResult.safeguardingTriggered
        ? `TUTOR_SAFEGUARDING_${pipelineResult.safeguardingCategory}`
        : "TUTOR_TURN_BLOCKED_OR_PAUSED",
    resourceType: "StudySession",
    resourceId: persisted.studySession.id,
    outcome: pipelineResult.released
      ? AuditOutcome.ALLOWED
      : AuditOutcome.SAFETY_BLOCKED,
    metadata: {
      strategyKey: slmDecision.selectedStrategyKey,
      outcomeRecorded: Boolean(persisted.outcomeRecordId),
    },
  });

  return {
    sessionId: persisted.studySession.id,
    status: persisted.studySession.status,
    released: pipelineResult.released,
    suspendedDueToInvalidScope: pipelineResult.suspendedDueToInvalidScope,
    safeguardingTriggered: pipelineResult.safeguardingTriggered,
    safeguardingCategory: pipelineResult.safeguardingCategory,
    responseText: finalResponseText,
    pedagogicalSteps: finalSteps,
    question,
    evaluation,
    outcomeRecordId: persisted.outcomeRecordId,
    slmDecision,
    safetyStages: pipelineResult.stages,
    review: null,
  };
}

async function finalizeOrPauseSession(
  session: AuthSession,
  studentProfileId: string,
  sessionId: string | null,
  subjectId: string,
  objectiveId: string | null,
  objectiveTitle: string,
  status: StudySessionStatus,
  studentFeedback: string | null
): Promise<SessionReviewSummary> {
  const updated = await withVault1RuntimeRole(
    { studentProfileId },
    async (tx) => {
      if (sessionId) {
        return tx.studySession.update({
          where: { id: sessionId },
          data: {
            status,
            endedAt: status === StudySessionStatus.COMPLETED ? new Date() : null,
          },
        });
      }
      return tx.studySession.create({
        data: {
          studentProfileId,
          subjectId,
          objectiveId,
          status,
          selectedStrategyKey: "metacognitive-reflection",
          aiProviderId: multiCapabilityAiProvider.providerId,
          endedAt: status === StudySessionStatus.COMPLETED ? new Date() : null,
        },
      });
    }
  );

  const summary = (updated.summaryJson ?? {}) as Record<string, unknown>;
  const independentCorrectCount =
    typeof summary.independentCorrectCount === "number"
      ? summary.independentCorrectCount
      : 0;
  const assistedCorrectCount =
    typeof summary.assistedCorrectCount === "number"
      ? summary.assistedCorrectCount
      : 0;
  const totalAttempts =
    typeof summary.totalAttempts === "number" ? summary.totalAttempts : 0;
  const misconceptionsIdentified = Array.isArray(summary.misconceptions)
    ? (summary.misconceptions as string[])
    : [];
  const strategiesUsed = Array.isArray(summary.strategiesUsed)
    ? (summary.strategiesUsed as string[])
    : ["guided-practice"];

  const retrievalDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * 3);

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetStudentId: studentProfileId,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action:
      status === StudySessionStatus.COMPLETED
        ? "TUTOR_SESSION_FINISHED"
        : "TUTOR_SESSION_PAUSED",
    resourceType: "StudySession",
    resourceId: updated.id,
    outcome: AuditOutcome.ALLOWED,
    metadata: { studentFeedback },
  });

  return {
    sessionId: updated.id,
    status,
    objectivesPractised: [objectiveTitle],
    demonstratedUnderstanding:
      independentCorrectCount > 0
        ? [
            `Solved ${independentCorrectCount} item(s) independently on ${objectiveTitle}`,
          ]
        : [],
    areasRequiringPractice:
      independentCorrectCount === 0 || misconceptionsIdentified.length > 0
        ? [
            `Revisit ${objectiveTitle} with an unassisted retrieval check`,
          ]
        : [],
    misconceptionsIdentified,
    strategiesUsed,
    independentCorrectCount,
    assistedCorrectCount,
    totalAttempts,
    recommendedNextSession:
      independentCorrectCount > 0
        ? `Short spaced retrieval check on ${objectiveTitle} in 3 days`
        : `Guided worked example followed by 1 independent attempt on ${objectiveTitle}`,
    scheduledRetrievalCheckDate: retrievalDate.toISOString(),
    studentFriendlySummary:
      status === StudySessionStatus.COMPLETED
        ? `Great job finishing your study session on ${objectiveTitle}. You completed ${totalAttempts} attempt(s) (${independentCorrectCount} independent, ${assistedCorrectCount} with hints). Come back in a few days for a quick memory check.`
        : `Session paused—your progress on ${objectiveTitle} is saved and you can stop or come back whenever you are ready.`,
  };
}
