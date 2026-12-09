import type { MasteryEvidenceKind } from "@prisma/client";

/**
 * MODULE: Deterministic Assessment Preparation Planner (Section 8)
 * ============================================================================
 * Pure, deterministic planner modularised so the future Vault 3 SLM can
 * enhance strategy selection without rewriting Classroom Intelligence.
 *
 * Rules:
 * - Prioritises weaker mastery topics first.
 * - Accounts for available study days before the assessment date.
 * - Produces short, manageable sessions (20–30 minutes).
 * - Balances REVISION, INDEPENDENT_PRACTICE, and later RETRIEVAL_CHECK.
 * - Preserves teacher-specific required methods on every session.
 * - Recalculates cleanly when the assessment date changes.
 * - Explicitly distinguishes ESTIMATED mastery from DEMONSTRATED mastery
 *   (viewing or completing a revision session never marks a topic mastered).
 */

export interface PlannerObjectiveInput {
  objectiveId: string;
  title: string;
  strand: string;
  estimatedMastery: number; // 0..1
  masteryKind: MasteryEvidenceKind;
  requiredMethodName: string | null;
}

export interface PlannerInput {
  assessmentTitle: string;
  assessmentDate: Date;
  referenceDate?: Date;
  objectives: PlannerObjectiveInput[];
  maxSessionMinutes?: number;
}

export interface PlannedStudySession {
  scheduledDate: Date;
  durationMinutes: number;
  sessionType: "REVISION" | "INDEPENDENT_PRACTICE" | "RETRIEVAL_CHECK";
  topicTitle: string;
  objectiveId: string;
  requiredMethodName: string | null;
  priorityRank: number;
  priorityReason: string;
  estimatedMastery: number;
  masteryKind: MasteryEvidenceKind;
}

export interface AssessmentPlanDraft {
  availableStudyDays: number;
  rationaleSummary: string;
  sessions: PlannedStudySession[];
  plannerVersion: "deterministic-planner-v1";
  mlTrainingUsed: false;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

export function buildDeterministicAssessmentPlan(
  input: PlannerInput
): AssessmentPlanDraft {
  const now = input.referenceDate ?? new Date();
  const msPerDay = 1000 * 60 * 60 * 24;
  const rawDays = Math.floor(
    (input.assessmentDate.getTime() - now.getTime()) / msPerDay
  );
  const availableStudyDays = Math.max(1, Math.min(rawDays, 42));
  const durationMinutes = Math.max(15, Math.min(input.maxSessionMinutes ?? 25, 35));

  // Sort weakest estimated mastery first; ESTIMATED prioritised ahead of DEMONSTRATED on ties
  const ranked = [...input.objectives].sort((a, b) => {
    if (a.estimatedMastery !== b.estimatedMastery) {
      return a.estimatedMastery - b.estimatedMastery;
    }
    if (a.masteryKind !== b.masteryKind) {
      return a.masteryKind === "ESTIMATED" ? -1 : 1;
    }
    return a.title.localeCompare(b.title);
  });

  const sessions: PlannedStudySession[] = [];
  if (ranked.length === 0) {
    return {
      availableStudyDays,
      rationaleSummary:
        "No approved learning objectives available to schedule yet.",
      sessions: [],
      plannerVersion: "deterministic-planner-v1",
      mlTrainingUsed: false,
    };
  }

  // Schedule 1 revision + 1 independent practice for each objective (weakest first),
  // followed by spaced retrieval checks in the final third of available days.
  let dayCursor = 1;

  ranked.forEach((obj, idx) => {
    const priorityRank = idx + 1;
    const pct = Math.round(obj.estimatedMastery * 100);
    const masteryLabel =
      obj.masteryKind === "DEMONSTRATED"
        ? `demonstrated mastery (${pct}%)`
        : `estimated mastery (${pct}%, not yet independently demonstrated)`;

    const revisionDay = Math.min(dayCursor, Math.max(1, availableStudyDays - 1));
    sessions.push({
      scheduledDate: addDays(now, revisionDay),
      durationMinutes,
      sessionType: "REVISION",
      topicTitle: obj.title,
      objectiveId: obj.objectiveId,
      requiredMethodName: obj.requiredMethodName,
      priorityRank,
      priorityReason: `Priority #${priorityRank}: ${masteryLabel}. Focused revision using ${obj.requiredMethodName ?? "approved class method"}.`,
      estimatedMastery: obj.estimatedMastery,
      masteryKind: obj.masteryKind,
    });

    const practiceDay = Math.min(
      revisionDay + 1,
      Math.max(1, availableStudyDays - 1)
    );
    sessions.push({
      scheduledDate: addDays(now, practiceDay),
      durationMinutes,
      sessionType: "INDEPENDENT_PRACTICE",
      topicTitle: obj.title,
      objectiveId: obj.objectiveId,
      requiredMethodName: obj.requiredMethodName,
      priorityRank,
      priorityReason: `Follow-up independent practice to test whether you can apply ${obj.requiredMethodName ?? "the class method"} without hints.`,
      estimatedMastery: obj.estimatedMastery,
      masteryKind: obj.masteryKind,
    });

    // Spaced retrieval check scheduled later (at least 2 days after practice if time allows)
    const retrievalDay = Math.min(
      Math.max(practiceDay + 2, Math.ceil(availableStudyDays * 0.75)),
      availableStudyDays
    );
    sessions.push({
      scheduledDate: addDays(now, retrievalDay),
      durationMinutes: Math.max(15, durationMinutes - 5),
      sessionType: "RETRIEVAL_CHECK",
      topicTitle: obj.title,
      objectiveId: obj.objectiveId,
      requiredMethodName: obj.requiredMethodName,
      priorityRank,
      priorityReason: `Spaced retrieval check before ${input.assessmentTitle} to verify durable recall (distinguishing demonstrated mastery from lesson completion).`,
      estimatedMastery: obj.estimatedMastery,
      masteryKind: obj.masteryKind,
    });

    dayCursor = Math.min(dayCursor + 1, Math.max(1, availableStudyDays - 2));
  });

  sessions.sort(
    (a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime()
  );

  const weakest = ranked[0];
  const rationaleSummary = `Planned ${sessions.length} short (${durationMinutes}-min) sessions across ${availableStudyDays} available study day(s) for "${input.assessmentTitle}". Prioritised "${weakest.title}" first (${Math.round(weakest.estimatedMastery * 100)}% ${weakest.masteryKind.toLowerCase()} mastery), combining revision, independent practice, and spaced retrieval checks while preserving teacher-specified methods.`;

  return {
    availableStudyDays,
    rationaleSummary,
    sessions,
    plannerVersion: "deterministic-planner-v1",
    mlTrainingUsed: false,
  };
}
