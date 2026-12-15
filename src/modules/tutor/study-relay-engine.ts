import {
  AuditOutcome,
  MasteryLearningState,
  VaultBoundary,
  type Prisma,
} from "@prisma/client";
import {
  assertCanAccessStudent,
  logAuditEvent,
} from "@/lib/auth/authorization";
import { AuthorizationError, type AuthSession } from "@/lib/auth/types";
import { withVault1RuntimeRole } from "@/lib/vaults/db-roles";
import { selectAdaptiveTeachingStrategy } from "@/modules/slm/adaptive-engine";
import {
  computeUpdatedMasteryState,
  evaluateRetentionOverTime,
} from "@/modules/student-intelligence/mastery-retention";
import {
  evaluateStudentAnswer,
  findPracticeQuestion,
} from "./answer-evaluator";
import { evaluateReferenceAnswer } from "./reference-answer-evaluator";

export interface RelayStudentFeedback {
  madeSense?: boolean;
  wantAnotherExample?: boolean;
  difficultyFeel?: "TOO_EASY" | "ABOUT_RIGHT" | "TOO_DIFFICULT";
  selfConfidence?: number; // 0..1 stored separately from demonstrated mastery
}

export interface AdaptiveRelayReview {
  relayId: string;
  whatWasStudied: string;
  demonstratedIndependently: string[];
  whereAssistanceWasRequired: string[];
  misconceptionsIdentified: string[];
  teachingStrategiesAttempted: string[];
  evidenceOfImprovement: string;
  remainingUncertainty: string;
  recommendedNextSteps: string;
  recommendedFutureRetrievalCheck: string;
  studentFeedbackRecorded: RelayStudentFeedback;
  studentFriendlySummary: string;
}

export interface RunStudyRelayStepInput {
  studentProfileId: string;
  subjectId: string;
  objectiveId: string;
  relayId?: string;
  questionId: string;
  action:
    | "START"
    | "ANSWER"
    | "HINT"
    | "EXPLAIN_ANOTHER_WAY"
    | "WORKED_EXAMPLE"
    | "PRACTICE_QUESTION"
    | "RETRIEVAL_CHECK"
    | "FINISH";
  studentAnswer?: string;
  hintsUsedOnItem?: number;
  studentFeedback?: RelayStudentFeedback;
  allowControlledExploration?: boolean;
  simulatedDate?: Date; // For reproducible multi-day synthetic journeys
}

/**
 * Executes a purposeful Adaptive Study Relay step inside Vault 1 (`studdzi_vault1_runtime`).
 * - Strictly STUDENT-only (`SUBMIT_STUDY_TURN`).
 * - Persists StudyRelay, StrategyDecisionLog, LearningOutcome, and updated 7-state MasteryEstimate.
 * - Zero external AI calls or paid API expenditure.
 */
export async function runAdaptiveStudyRelayStep(
  session: AuthSession,
  input: RunStudyRelayStepInput
) {
  await assertCanAccessStudent(
    session,
    input.studentProfileId,
    "SUBMIT_STUDY_TURN"
  );

  const now = input.simulatedDate ?? new Date();
  const question = findPracticeQuestion(input.questionId);

  const ctx = await withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      const [profile, subject, objective, mastery, existingRelay, priorDecisions] =
        await Promise.all([
          tx.studentProfile.findUnique({
            where: { id: input.studentProfileId },
          }),
          tx.subject.findFirst({
            where: {
              id: input.subjectId,
              studentProfileId: input.studentProfileId,
            },
            include: { assessments: { orderBy: { dueDate: "asc" }, take: 1 } },
          }),
          tx.curriculumObjective.findFirst({
            where: { id: input.objectiveId, subjectId: input.subjectId },
          }),
          tx.masteryEstimate.findUnique({
            where: {
              studentProfileId_objectiveId: {
                studentProfileId: input.studentProfileId,
                objectiveId: input.objectiveId,
              },
            },
          }),
          input.relayId
            ? tx.studyRelay.findFirst({
                where: {
                  id: input.relayId,
                  studentProfileId: input.studentProfileId,
                },
              })
            : Promise.resolve(null),
          tx.strategyDecisionLog.findMany({
            where: {
              studentProfileId: input.studentProfileId,
              objectiveId: input.objectiveId,
            },
            orderBy: { createdAt: "asc" },
            take: 10,
          }),
        ]);

      if (!profile || !subject || !objective) {
        throw new AuthorizationError(
          "Student, subject, or objective not found in authorised scope.",
          404,
          "NOT_FOUND"
        );
      }

      return {
        profile,
        subject,
        objective,
        mastery,
        existingRelay,
        priorDecisions,
      };
    }
  );

  const prevState = {
    currentMasteryLevel: ctx.mastery?.masteryLevel ?? 0.35,
    currentLearningState:
      ctx.mastery?.learningState ?? MasteryLearningState.NOT_ASSESSED,
    currentUncertainty: ctx.mastery?.retentionUncertainty ?? 0.3,
    evidenceCount: ctx.mastery?.evidenceCount ?? 0,
    independentCorrectCount: ctx.mastery?.independentCorrectCount ?? 0,
    assistedCorrectCount: ctx.mastery?.assistedCorrectCount ?? 0,
    lastRecalledAt: ctx.mastery?.lastRecalledAt ?? null,
    nextRetrievalDueAt: ctx.mastery?.nextRetrievalDueAt ?? null,
  };

  const retentionCheck = evaluateRetentionOverTime(prevState, now);

  const evaluation =
    (input.action === "ANSWER" || input.action === "RETRIEVAL_CHECK") &&
    input.studentAnswer
      ? evaluateReferenceAnswer({
          studentProfileId: input.studentProfileId,
          questionId: input.questionId,
          studentAnswer: input.studentAnswer,
          hintsUsed: input.hintsUsedOnItem ?? 0,
        }) ?? evaluateStudentAnswer({
          question,
          studentAnswer: input.studentAnswer,
          hintsUsed: input.hintsUsedOnItem ?? 0,
        })
      : null;

  const updatedMastery = evaluation
    ? computeUpdatedMasteryState(
        {
          ...prevState,
          currentLearningState: retentionCheck.effectiveLearningState,
          currentUncertainty: retentionCheck.retentionUncertainty,
        },
        {
          outcomeVerdict: evaluation.verdict,
          performanceMode: evaluation.performanceMode,
          scoreNormalized: evaluation.scoreNormalized,
          isDelayedRetrievalCheck:
            input.action === "RETRIEVAL_CHECK" ||
            retentionCheck.reviewRecommended,
          evaluatedAt: now,
        }
      )
    : null;

  const priorAttempts = ctx.priorDecisions.map((d) => ({
    strategyKey: d.strategyKey,
    improved: d.outcomeImproved ?? false,
  }));

  const existingMisconceptions = Array.isArray(ctx.existingRelay?.misconceptionsJson)
    ? (ctx.existingRelay.misconceptionsJson as string[])
    : [];
  const existingStrategies = Array.isArray(ctx.existingRelay?.strategiesAttemptedJson)
    ? (ctx.existingRelay.strategiesAttemptedJson as string[])
    : [];

  const nearestAssessment = ctx.subject.assessments[0];
  const daysUntilAssessment = nearestAssessment
    ? Math.max(
        0,
        Math.ceil(
          (nearestAssessment.dueDate.getTime() - now.getTime()) /
            (1000 * 60 * 60 * 24)
        )
      )
    : null;

  const mappedFeedback =
    input.studentFeedback?.madeSense === false
      ? "UNCLEAR"
      : input.studentFeedback?.difficultyFeel === "TOO_DIFFICULT"
        ? "TOO_HARD"
        : input.studentFeedback?.difficultyFeel === "TOO_EASY"
          ? "TOO_EASY"
          : input.studentFeedback?.difficultyFeel === "ABOUT_RIGHT"
            ? "JUST_RIGHT"
            : null;

  const slmDecision = selectAdaptiveTeachingStrategy({
    educationalStage: ctx.profile.educationalStage,
    objectiveTitle: ctx.objective.title,
    hasRequiredTeacherMethod: true,
    masteryLevel: updatedMastery?.masteryLevel ?? prevState.currentMasteryLevel,
    learningState:
      updatedMastery?.learningState ?? retentionCheck.effectiveLearningState,
    retentionUncertainty:
      updatedMastery?.retentionUncertainty ?? retentionCheck.retentionUncertainty,
    recentMisconceptionCount:
      existingMisconceptions.length +
      (evaluation?.misconceptionCategory ? 1 : 0),
    independentCorrectCount:
      updatedMastery?.independentCorrectCount ??
      prevState.independentCorrectCount,
    assistedCorrectCount:
      updatedMastery?.assistedCorrectCount ?? prevState.assistedCorrectCount,
    previousHintsRequired: input.hintsUsedOnItem ?? 0,
    priorAttempts,
    daysUntilAssessment,
    availableStudyMinutes:
      ctx.profile.educationalStage === "PRIMARY" ? 15 : 25,
    studentFeedback: mappedFeedback,
    action: input.action === "FINISH" ? "END_REVIEW" : input.action,
    lastAnswerVerdict: evaluation?.verdict,
    allowControlledExploration: input.allowControlledExploration,
  });

  const persisted = await withVault1RuntimeRole(
    { studentProfileId: input.studentProfileId },
    async (tx) => {
      const nextMisconceptions =
        evaluation?.misconceptionCategory &&
        !existingMisconceptions.includes(evaluation.misconceptionCategory)
          ? [...existingMisconceptions, evaluation.misconceptionCategory]
          : existingMisconceptions;

      const nextStrategies = existingStrategies.includes(
        slmDecision.strategyKey
      )
        ? existingStrategies
        : [...existingStrategies, slmDecision.strategyKey];

      const indCount =
        (ctx.existingRelay?.independentCorrectCount ?? 0) +
        (evaluation?.verdict === "CORRECT" &&
        evaluation.performanceMode === "INDEPENDENT"
          ? 1
          : 0);
      const asstCount =
        (ctx.existingRelay?.assistedCorrectCount ?? 0) +
        (evaluation?.verdict === "CORRECT" &&
        evaluation.performanceMode === "ASSISTED"
          ? 1
          : 0);
      const hintsTotal =
        (ctx.existingRelay?.hintsUsedCount ?? 0) +
        (input.action === "HINT" ? 1 : 0);

      const resultingState =
        updatedMastery?.learningState ?? retentionCheck.effectiveLearningState;
      const nextRetrievalAt =
        updatedMastery?.nextRetrievalDueAt ??
        new Date(now.getTime() + 1000 * 60 * 60 * 24 * 2);

      const review: AdaptiveRelayReview | null =
        input.action === "FINISH"
          ? {
              relayId: ctx.existingRelay?.id ?? "new",
              whatWasStudied: `${ctx.subject.name}: ${ctx.objective.title}`,
              demonstratedIndependently:
                indCount > 0
                  ? [
                      `Solved ${indCount} fresh item(s) independently using ${question.requiredTeacherMethod}.`,
                    ]
                  : [],
              whereAssistanceWasRequired:
                asstCount > 0 || hintsTotal > 0
                  ? [
                      `Used ${hintsTotal} hint(s) and completed ${asstCount} assisted step(s).`,
                    ]
                  : [],
              misconceptionsIdentified: nextMisconceptions,
              teachingStrategiesAttempted: nextStrategies,
              evidenceOfImprovement:
                indCount > 0
                  ? "Progressed to unassisted accuracy following guided adaptation."
                  : asstCount > 0
                    ? "Demonstrated understanding with assistance; ready for an unassisted check next."
                    : "Early practice evidence recorded; continuing with adapted scaffolding.",
              remainingUncertainty: `Retention uncertainty is ${Math.round((updatedMastery?.retentionUncertainty ?? retentionCheck.retentionUncertainty) * 100)}% (${resultingState}).`,
              recommendedNextSteps:
                resultingState === "RETAINED_OVER_TIME"
                  ? "Move to your next priority topic and revisit this briefly before your assessment."
                  : resultingState === "DEMONSTRATED_INDEPENDENTLY"
                    ? "Schedule a short delayed retrieval check to confirm long-term retention."
                    : "Try one fresh unassisted question using your class method.",
              recommendedFutureRetrievalCheck: nextRetrievalAt.toISOString(),
              studentFeedbackRecorded: input.studentFeedback ?? {},
              studentFriendlySummary: `Well done finishing this short study relay on ${ctx.objective.title}. You completed ${indCount} step(s) independently and ${asstCount} with hints.`,
            }
          : null;

      const relay = ctx.existingRelay
        ? await tx.studyRelay.update({
            where: { id: ctx.existingRelay.id },
            data: {
              status: input.action === "FINISH" ? "COMPLETED" : "ACTIVE",
              resultingLearningState: resultingState,
              independentCorrectCount: indCount,
              assistedCorrectCount: asstCount,
              hintsUsedCount: hintsTotal,
              misconceptionsJson: nextMisconceptions as Prisma.InputJsonValue,
              strategiesAttemptedJson: nextStrategies as Prisma.InputJsonValue,
              studentFeedbackJson: (input.studentFeedback ??
                ctx.existingRelay.studentFeedbackJson) as Prisma.InputJsonValue,
              reviewJson: (review ??
                ctx.existingRelay.reviewJson) as Prisma.InputJsonValue,
              recommendedNextRelay: review?.recommendedNextSteps ?? null,
              scheduledRetrievalAt: nextRetrievalAt,
              completedAt: input.action === "FINISH" ? now : null,
            },
          })
        : await tx.studyRelay.create({
            data: {
              studentProfileId: input.studentProfileId,
              subjectId: input.subjectId,
              objectiveId: input.objectiveId,
              status: input.action === "FINISH" ? "COMPLETED" : "ACTIVE",
              goalSummary: `Focused relay on ${ctx.objective.title}`,
              targetDurationMinutes:
                ctx.profile.educationalStage === "PRIMARY" ? 15 : 25,
              initialLearningState: retentionCheck.effectiveLearningState,
              resultingLearningState: resultingState,
              independentCorrectCount: indCount,
              assistedCorrectCount: asstCount,
              hintsUsedCount: hintsTotal,
              misconceptionsJson: nextMisconceptions as Prisma.InputJsonValue,
              strategiesAttemptedJson: nextStrategies as Prisma.InputJsonValue,
              studentFeedbackJson: (input.studentFeedback ??
                {}) as Prisma.InputJsonValue,
              reviewJson: (review ?? {}) as Prisma.InputJsonValue,
              recommendedNextRelay: review?.recommendedNextSteps ?? null,
              scheduledRetrievalAt: nextRetrievalAt,
              completedAt: input.action === "FINISH" ? now : null,
            },
          });

      // Record explainable StrategyDecisionLog in Vault 1
      await tx.strategyDecisionLog.create({
        data: {
          studentProfileId: input.studentProfileId,
          subjectId: input.subjectId,
          objectiveId: input.objectiveId,
          studyRelayId: relay.id,
          slmVersion: slmDecision.slmVersion,
          strategyKey: slmDecision.strategyKey,
          strategyVersion: slmDecision.strategyVersion,
          rationale: slmDecision.rationale,
          decisionConfidence: slmDecision.decisionConfidence,
          wasExploratory: slmDecision.wasExploratory,
          inputFeaturesJson:
            slmDecision.inputFeaturesRecorded as Prisma.InputJsonValue,
          outcomeImproved: evaluation
            ? evaluation.verdict === "CORRECT"
            : null,
          observedPostScore: evaluation?.scoreNormalized ?? null,
          createdAt: now,
        },
      });

      // Update longitudinal MasteryEstimate (keeping studentSelfConfidence separate!)
      if (updatedMastery) {
        await tx.masteryEstimate.upsert({
          where: {
            studentProfileId_objectiveId: {
              studentProfileId: input.studentProfileId,
              objectiveId: input.objectiveId,
            },
          },
          update: {
            masteryLevel: updatedMastery.masteryLevel,
            learningState: updatedMastery.learningState,
            retentionUncertainty: updatedMastery.retentionUncertainty,
            evidenceCount: updatedMastery.evidenceCount,
            independentCorrectCount: updatedMastery.independentCorrectCount,
            assistedCorrectCount: updatedMastery.assistedCorrectCount,
            lastRecalledAt: updatedMastery.lastRecalledAt,
            nextRetrievalDueAt: updatedMastery.nextRetrievalDueAt,
            studentSelfConfidence:
              input.studentFeedback?.selfConfidence ??
              ctx.mastery?.studentSelfConfidence ??
              null,
            misconceptionNotes: nextMisconceptions as Prisma.InputJsonValue,
            lastAssessedAt: now,
          },
          create: {
            studentProfileId: input.studentProfileId,
            subjectId: input.subjectId,
            objectiveId: input.objectiveId,
            masteryLevel: updatedMastery.masteryLevel,
            learningState: updatedMastery.learningState,
            retentionUncertainty: updatedMastery.retentionUncertainty,
            evidenceCount: updatedMastery.evidenceCount,
            independentCorrectCount: updatedMastery.independentCorrectCount,
            assistedCorrectCount: updatedMastery.assistedCorrectCount,
            lastRecalledAt: updatedMastery.lastRecalledAt,
            nextRetrievalDueAt: updatedMastery.nextRetrievalDueAt,
            studentSelfConfidence:
              input.studentFeedback?.selfConfidence ?? null,
            misconceptionNotes: nextMisconceptions as Prisma.InputJsonValue,
            lastAssessedAt: now,
          },
        });

        await tx.learningOutcome.create({
          data: {
            studentProfileId: input.studentProfileId,
            subjectId: input.subjectId,
            objectiveId: input.objectiveId,
            outcomeType: `${evaluation!.verdict}_${evaluation!.performanceMode}`,
            scoreNormalized: evaluation!.scoreNormalized,
            confidenceBand: updatedMastery.learningState,
            misconceptionTags: (evaluation!.misconceptionCategory
              ? [evaluation!.misconceptionCategory]
              : []) as Prisma.InputJsonValue,
            strategyKeyUsed: `${slmDecision.strategyKey}@${slmDecision.strategyVersion}`,
            recordedAt: now,
          },
        });
      }

      return { relay, review };
    }
  );

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetStudentId: input.studentProfileId,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action: `STUDY_RELAY_${input.action}`,
    resourceType: "StudyRelay",
    resourceId: persisted.relay.id,
    outcome: AuditOutcome.ALLOWED,
    metadata: {
      strategyKey: slmDecision.strategyKey,
      resultingLearningState: persisted.relay.resultingLearningState,
    },
  });

  return {
    relayId: persisted.relay.id,
    status: persisted.relay.status,
    evaluation,
    masteryState: updatedMastery,
    retentionSnapshot: retentionCheck,
    slmDecision,
    review: persisted.review,
  };
}
