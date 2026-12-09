import type { AuthSession } from "@/lib/auth/types";
import { assertCanAccessStudent } from "@/lib/auth/authorization";
import { withVault1RuntimeRole } from "@/lib/vaults/db-roles";
import { evaluateRetentionOverTime } from "./mastery-retention";

/**
 * MODULE: Longitudinal Student Intelligence Profile (Vault 1 — Section 2)
 * ============================================================================
 * Aggregates private longitudinal learning evidence per student inside Vault 1:
 * - Strictly distinguishes OBSERVED FACTS (independent/assisted attempts,
 *   misconceptions, hints, strategy history, student feedback, self-confidence)
 *   from INFERRED ESTIMATES (mastery level, confidence interval, retention
 *   uncertainty, recommended next relay).
 * - Never diagnoses students, assigns permanent learning styles, infers
 *   medical conditions, or interprets response speed as intelligence.
 */

export interface ObjectiveLongitudinalSnapshot {
  objectiveId: string;
  subjectId: string;
  subjectName: string;
  title: string;
  // Observed facts
  observed: {
    evidenceCount: number;
    independentCorrectCount: number;
    assistedCorrectCount: number;
    misconceptions: string[];
    lastRecalledAt: string | null;
    studentSelfConfidence: number | null;
  };
  // Inferred estimates (clearly separated from observed facts)
  inferred: {
    masteryLevel: number;
    learningState: string;
    confidenceInterval: number;
    retentionUncertainty: number;
    reviewRecommended: boolean;
    nextRetrievalDueAt: string | null;
  };
  plainEnglishRecommendation: string;
}

export async function getLongitudinalStudentProfile(
  session: AuthSession,
  studentProfileId: string,
  asOfDate: Date = new Date()
) {
  await assertCanAccessStudent(session, studentProfileId, "READ_PROFILE");

  const data = await withVault1RuntimeRole(
    { studentProfileId },
    async (tx) => {
      const [profile, estimates, relays, decisions] = await Promise.all([
        tx.studentProfile.findUnique({
          where: { id: studentProfileId },
          include: {
            account: { select: { displayName: true, isSynthetic: true } },
            assessments: {
              orderBy: { dueDate: "asc" },
              include: { subject: { select: { name: true } } },
            },
          },
        }),
        tx.masteryEstimate.findMany({
          where: { studentProfileId },
          include: {
            subject: { select: { id: true, name: true } },
            objective: { select: { id: true, title: true } },
          },
        }),
        tx.studyRelay.findMany({
          where: { studentProfileId },
          orderBy: { createdAt: "desc" },
          take: 15,
        }),
        tx.strategyDecisionLog.findMany({
          where: { studentProfileId },
          orderBy: { createdAt: "desc" },
          take: 25,
        }),
      ]);
      return { profile, estimates, relays, decisions };
    }
  );

  const objectives: ObjectiveLongitudinalSnapshot[] = data.estimates.map(
    (est) => {
      const retention = evaluateRetentionOverTime(
        {
          currentMasteryLevel: est.masteryLevel,
          currentLearningState: est.learningState,
          currentUncertainty: est.retentionUncertainty,
          evidenceCount: est.evidenceCount,
          independentCorrectCount: est.independentCorrectCount,
          assistedCorrectCount: est.assistedCorrectCount,
          lastRecalledAt: est.lastRecalledAt,
          nextRetrievalDueAt: est.nextRetrievalDueAt,
        },
        asOfDate
      );

      const misconceptions = Array.isArray(est.misconceptionNotes)
        ? (est.misconceptionNotes as string[])
        : [];

      let plainEnglishRecommendation =
        "A short guided practice relay will help build confidence here.";
      if (retention.reviewRecommended) {
        plainEnglishRecommendation =
          "You did well on this earlier—a quick 5-minute memory check will help keep it fresh.";
      } else if (est.learningState === "DEMONSTRATED_WITH_ASSISTANCE") {
        plainEnglishRecommendation =
          "You solved this with hints—try one fresh question on your own to lock it in.";
      } else if (
        est.learningState === "DEMONSTRATED_INDEPENDENTLY" ||
        est.learningState === "RETAINED_OVER_TIME"
      ) {
        plainEnglishRecommendation =
          "Strong independent understanding—no need to re-teach right now.";
      } else if (misconceptions.length > 0) {
        plainEnglishRecommendation =
          "Let's revisit one tricky step together using a clear worked example.";
      }

      return {
        objectiveId: est.objectiveId,
        subjectId: est.subjectId,
        subjectName: est.subject.name,
        title: est.objective.title,
        observed: {
          evidenceCount: est.evidenceCount,
          independentCorrectCount: est.independentCorrectCount,
          assistedCorrectCount: est.assistedCorrectCount,
          misconceptions,
          lastRecalledAt: est.lastRecalledAt?.toISOString() ?? null,
          studentSelfConfidence: est.studentSelfConfidence ?? null,
        },
        inferred: {
          masteryLevel: est.masteryLevel,
          learningState: retention.effectiveLearningState,
          confidenceInterval: est.confidenceInterval,
          retentionUncertainty: retention.retentionUncertainty,
          reviewRecommended: retention.reviewRecommended,
          nextRetrievalDueAt: est.nextRetrievalDueAt?.toISOString() ?? null,
        },
        plainEnglishRecommendation,
      };
    }
  );

  // Prioritise next recommended topic: REVIEW_RECOMMENDED or weakest non-independent first
  const sortedForNext = [...objectives].sort((a, b) => {
    const score = (o: ObjectiveLongitudinalSnapshot) => {
      if (o.inferred.reviewRecommended) return 0.2;
      if (o.inferred.learningState === "DEMONSTRATED_WITH_ASSISTANCE") return 0.35;
      if (
        o.inferred.learningState === "DEMONSTRATED_INDEPENDENTLY" ||
        o.inferred.learningState === "RETAINED_OVER_TIME"
      ) {
        return 0.95;
      }
      return o.inferred.masteryLevel;
    };
    return score(a) - score(b);
  });

  const improvedObjectives = objectives.filter(
    (o) =>
      o.observed.independentCorrectCount > 0 ||
      o.inferred.learningState === "DEMONSTRATED_INDEPENDENTLY" ||
      o.inferred.learningState === "RETAINED_OVER_TIME"
  );

  return {
    studentProfileId,
    displayName: data.profile?.account.displayName ?? "Student",
    educationalStage: data.profile?.educationalStage ?? "SECONDARY",
    recommendedNextObjective: sortedForNext[0] ?? null,
    improvedObjectives,
    objectives,
    completedRelaysCount: data.relays.filter((r) => r.status === "COMPLETED")
      .length,
    recentRelays: data.relays,
    recentStrategyDecisionsCount: data.decisions.length,
    nonDiagnosticNotice:
      "Profile tracks observed practice evidence and provisional mastery estimates only; never assigns permanent learning styles or medical diagnoses.",
  };
}
