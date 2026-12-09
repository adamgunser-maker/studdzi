import type { MasteryLearningState } from "@prisma/client";
import { evaluateRetentionOverTime } from "@/modules/student-intelligence/mastery-retention";

/**
 * MODULE: Dynamic Assessment Preparation Planner (Section 7)
 * ============================================================================
 * Evolves study plans automatically after completed study relays:
 * - Prioritises topics by assessment relevance, knowledge gaps, recurring
 *   misconceptions, retention uncertainty, teacher instructions, and remaining
 *   preparation time.
 * - Does NOT repeatedly re-teach topics already demonstrated independently
 *   unless retention uncertainty indicates a brief retrieval check is due.
 * - Explains every recommendation in simple, encouraging student language.
 */

export interface DynamicPlanTopicInput {
  objectiveId: string;
  title: string;
  assessmentWeight: number; // 0..1
  masteryLevel: number;
  learningState: MasteryLearningState;
  retentionUncertainty: number;
  misconceptionCount: number;
  completedRelayCount: number;
  lastRecalledAt: Date | null;
  nextRetrievalDueAt: Date | null;
  requiredTeacherMethod: string | null;
}

export interface DynamicPlanRecommendation {
  objectiveId: string;
  title: string;
  actionType: "SKIP_MASTERED" | "RETRIEVAL_CHECK" | "INDEPENDENT_CHECK" | "FOCUSED_RELAY";
  priorityScore: number;
  suggestedMinutes: number;
  requiredTeacherMethod: string | null;
  studentFriendlyReason: string;
}

export function buildDynamicAdaptiveAssessmentPlan(input: {
  assessmentTitle: string;
  assessmentDate: Date;
  asOfDate: Date;
  defaultSessionMinutes?: number;
  topics: DynamicPlanTopicInput[];
}): {
  assessmentTitle: string;
  daysRemaining: number;
  recommendations: DynamicPlanRecommendation[];
  skippedMasteredTopics: string[];
} {
  const daysRemaining = Math.max(
    1,
    Math.ceil(
      (input.assessmentDate.getTime() - input.asOfDate.getTime()) /
        (1000 * 60 * 60 * 24)
    )
  );
  const baseMins = input.defaultSessionMinutes ?? 15;

  const scored: DynamicPlanRecommendation[] = [];
  const skippedMasteredTopics: string[] = [];

  for (const t of input.topics) {
    const retention = evaluateRetentionOverTime(
      {
        currentMasteryLevel: t.masteryLevel,
        currentLearningState: t.learningState,
        currentUncertainty: t.retentionUncertainty,
        evidenceCount: t.completedRelayCount,
        independentCorrectCount:
          t.learningState === "DEMONSTRATED_INDEPENDENTLY" ||
          t.learningState === "RETAINED_OVER_TIME"
            ? 2
            : 0,
        assistedCorrectCount:
          t.learningState === "DEMONSTRATED_WITH_ASSISTANCE" ? 1 : 0,
        lastRecalledAt: t.lastRecalledAt,
        nextRetrievalDueAt: t.nextRetrievalDueAt,
      },
      input.asOfDate
    );

    const isFreshlyIndependent =
      (t.learningState === "DEMONSTRATED_INDEPENDENTLY" ||
        t.learningState === "RETAINED_OVER_TIME") &&
      !retention.reviewRecommended;

    if (isFreshlyIndependent) {
      skippedMasteredTopics.push(t.title);
      scored.push({
        objectiveId: t.objectiveId,
        title: t.title,
        actionType: "SKIP_MASTERED",
        priorityScore: 0.05,
        suggestedMinutes: 0,
        requiredTeacherMethod: t.requiredTeacherMethod,
        studentFriendlyReason: `You already showed strong independent understanding of ${t.title}—no need to re-teach it right now.`,
      });
      continue;
    }

    if (retention.reviewRecommended) {
      scored.push({
        objectiveId: t.objectiveId,
        title: t.title,
        actionType: "RETRIEVAL_CHECK",
        priorityScore: Number(
          (0.65 + retention.retentionUncertainty * 0.25 + t.assessmentWeight * 0.1).toFixed(3)
        ),
        suggestedMinutes: Math.max(8, Math.round(baseMins * 0.5)),
        requiredTeacherMethod: t.requiredTeacherMethod,
        studentFriendlyReason: `You did well on ${t.title} earlier—a quick memory check will help keep it fresh for ${input.assessmentTitle}.`,
      });
      continue;
    }

    if (t.learningState === "DEMONSTRATED_WITH_ASSISTANCE") {
      scored.push({
        objectiveId: t.objectiveId,
        title: t.title,
        actionType: "INDEPENDENT_CHECK",
        priorityScore: Number(
          (0.75 + t.assessmentWeight * 0.15).toFixed(3)
        ),
        suggestedMinutes: Math.max(10, Math.round(baseMins * 0.75)),
        requiredTeacherMethod: t.requiredTeacherMethod,
        studentFriendlyReason: `You solved ${t.title} with hints—let's try one fresh question on your own so you feel confident for ${input.assessmentTitle}.`,
      });
      continue;
    }

    // Developing / Introduced / Not Assessed
    const gapScore = 1 - t.masteryLevel;
    const misconceptionBoost = Math.min(0.25, t.misconceptionCount * 0.1);
    const priorityScore = Number(
      (
        gapScore * 0.6 +
        t.assessmentWeight * 0.25 +
        misconceptionBoost
      ).toFixed(3)
    );

    scored.push({
      objectiveId: t.objectiveId,
      title: t.title,
      actionType: "FOCUSED_RELAY",
      priorityScore,
      suggestedMinutes: baseMins,
      requiredTeacherMethod: t.requiredTeacherMethod,
      studentFriendlyReason:
        t.misconceptionCount > 0
          ? `Recommended next because we spotted a tricky step in ${t.title}—a short guided relay will clear it up.`
          : `Recommended next to build steady confidence in ${t.title} ahead of ${input.assessmentTitle}.`,
    });
  }

  scored.sort((a, b) => b.priorityScore - a.priorityScore);

  return {
    assessmentTitle: input.assessmentTitle,
    daysRemaining,
    recommendations: scored,
    skippedMasteredTopics,
  };
}
