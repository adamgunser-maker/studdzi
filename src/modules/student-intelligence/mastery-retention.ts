import type { MasteryLearningState } from "@prisma/client";

/**
 * MODULE: Transparent Mastery & Knowledge Retention Engine (Section 4)
 * ============================================================================
 * Seven explicit learning states:
 *   NOT_ASSESSED -> INTRODUCED -> DEVELOPING -> DEMONSTRATED_WITH_ASSISTANCE
 *   -> DEMONSTRATED_INDEPENDENTLY -> RETAINED_OVER_TIME / REVIEW_RECOMMENDED
 *
 * Core Epistemic & Pedagogical Invariants:
 * - Assisted correct answers NEVER promote an objective to
 *   DEMONSTRATED_INDEPENDENTLY or RETAINED_OVER_TIME.
 * - Time elapsed NEVER erases prior demonstrated mastery; instead, it
 *   increases `retentionUncertainty` and transitions to `REVIEW_RECOMMENDED`
 *   so a fresh independent retrieval check can confirm or update mastery.
 * - Student self-expressed confidence is stored separately from demonstrated
 *   ability.
 * - Response speed is NEVER interpreted as a measure of intelligence.
 */

export const MASTERY_RETENTION_CONFIG = Object.freeze({
  // EWMA weights (independent evidence carries substantially higher weight)
  independentAlpha: 0.28,
  assistedAlpha: 0.08,
  // Thresholds for state transitions
  independentMasteryThreshold: 0.72,
  retainedMasteryThreshold: 0.78,
  minDaysForRetentionCheck: 2,
  // Conservative spaced-repetition intervals (days)
  firstRetrievalDays: 2,
  secondRetrievalDays: 5,
  retainedRetrievalDays: 10,
  // Uncertainty growth per day after retrieval due date
  dailyUncertaintyGrowthAfterDue: 0.06,
  reviewUncertaintyThreshold: 0.45,
});

export interface MasteryStateInput {
  currentMasteryLevel: number;
  currentLearningState: MasteryLearningState;
  currentUncertainty: number;
  evidenceCount: number;
  independentCorrectCount: number;
  assistedCorrectCount: number;
  lastRecalledAt: Date | null;
  nextRetrievalDueAt: Date | null;
}

export interface MasteryEvidenceUpdate {
  outcomeVerdict:
    | "CORRECT"
    | "PARTIALLY_CORRECT"
    | "INCORRECT"
    | "CORRECT_WITH_WRONG_WORKING"
    | "PROHIBITED_METHOD"
    | "AMBIGUOUS"
    | "UNABLE_TO_EVALUATE";
  performanceMode: "INDEPENDENT" | "ASSISTED";
  scoreNormalized: number;
  isDelayedRetrievalCheck?: boolean;
  evaluatedAt: Date;
}

export interface MasteryUpdateResult {
  masteryLevel: number;
  learningState: MasteryLearningState;
  retentionUncertainty: number;
  evidenceCount: number;
  independentCorrectCount: number;
  assistedCorrectCount: number;
  lastRecalledAt: Date | null;
  nextRetrievalDueAt: Date;
  explanation: string;
}

/**
 * Applies time-based retention uncertainty WITHOUT erasing previously
 * demonstrated mastery. Recommends a retrieval check when uncertainty crosses
 * `reviewUncertaintyThreshold`.
 */
export function evaluateRetentionOverTime(
  state: MasteryStateInput,
  asOfDate: Date
): {
  effectiveLearningState: MasteryLearningState;
  retentionUncertainty: number;
  daysSinceLastRecall: number | null;
  reviewRecommended: boolean;
} {
  if (!state.lastRecalledAt) {
    return {
      effectiveLearningState: state.currentLearningState,
      retentionUncertainty: state.currentUncertainty,
      daysSinceLastRecall: null,
      reviewRecommended: false,
    };
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysSinceLastRecall = Math.max(
    0,
    Math.floor((asOfDate.getTime() - state.lastRecalledAt.getTime()) / msPerDay)
  );

  const dueDate =
    state.nextRetrievalDueAt ??
    new Date(
      state.lastRecalledAt.getTime() +
        MASTERY_RETENTION_CONFIG.firstRetrievalDays * msPerDay
    );
  const daysPastDue = Math.max(
    0,
    Math.floor((asOfDate.getTime() - dueDate.getTime()) / msPerDay)
  );

  const updatedUncertainty = Number(
    Math.min(
      0.95,
      state.currentUncertainty +
        daysPastDue * MASTERY_RETENTION_CONFIG.dailyUncertaintyGrowthAfterDue
    ).toFixed(3)
  );

  const wasDemonstrated =
    state.currentLearningState === "DEMONSTRATED_INDEPENDENTLY" ||
    state.currentLearningState === "RETAINED_OVER_TIME";

  const reviewRecommended =
    wasDemonstrated &&
    (daysPastDue > 0 ||
      updatedUncertainty >= MASTERY_RETENTION_CONFIG.reviewUncertaintyThreshold);

  return {
    effectiveLearningState: reviewRecommended
      ? "REVIEW_RECOMMENDED"
      : state.currentLearningState,
    retentionUncertainty: updatedUncertainty,
    daysSinceLastRecall,
    reviewRecommended,
  };
}

/**
 * Updates mastery level, learning state, uncertainty, and next spaced
 * retrieval schedule from new observed evidence.
 */
export function computeUpdatedMasteryState(
  prev: MasteryStateInput,
  evidence: MasteryEvidenceUpdate
): MasteryUpdateResult {
  const msPerDay = 1000 * 60 * 60 * 24;
  const isIndependentCorrect =
    evidence.outcomeVerdict === "CORRECT" &&
    evidence.performanceMode === "INDEPENDENT";
  const isAssistedCorrect =
    evidence.outcomeVerdict === "CORRECT" &&
    evidence.performanceMode === "ASSISTED";

  // Cap effective target score for assisted performance so it cannot push
  // mastery into independent/retained bands on its own
  const effectiveScore =
    evidence.performanceMode === "ASSISTED"
      ? Math.min(evidence.scoreNormalized, 0.65)
      : evidence.scoreNormalized;

  const alpha =
    evidence.performanceMode === "INDEPENDENT"
      ? MASTERY_RETENTION_CONFIG.independentAlpha
      : MASTERY_RETENTION_CONFIG.assistedAlpha;

  const rawMastery =
    prev.evidenceCount === 0
      ? Math.max(0.15, Math.min(0.85, effectiveScore * 0.7 + 0.15))
      : prev.currentMasteryLevel * (1 - alpha) + effectiveScore * alpha;

  const masteryLevel = Number(
    Math.max(0.05, Math.min(0.98, rawMastery)).toFixed(3)
  );

  const evidenceCount = prev.evidenceCount + 1;
  const independentCorrectCount =
    prev.independentCorrectCount + (isIndependentCorrect ? 1 : 0);
  const assistedCorrectCount =
    prev.assistedCorrectCount + (isAssistedCorrect ? 1 : 0);

  const daysSincePrevRecall = prev.lastRecalledAt
    ? (evidence.evaluatedAt.getTime() - prev.lastRecalledAt.getTime()) / msPerDay
    : 0;

  let learningState: MasteryLearningState = prev.currentLearningState;
  let retentionUncertainty = prev.currentUncertainty;
  let nextIntervalDays: number = MASTERY_RETENTION_CONFIG.firstRetrievalDays;
  let lastRecalledAt = prev.lastRecalledAt;
  let explanation = "";

  if (isIndependentCorrect) {
    lastRecalledAt = evidence.evaluatedAt;
    if (
      (evidence.isDelayedRetrievalCheck ||
        daysSincePrevRecall >=
          MASTERY_RETENTION_CONFIG.minDaysForRetentionCheck) &&
      independentCorrectCount >= 2 &&
      masteryLevel >= MASTERY_RETENTION_CONFIG.retainedMasteryThreshold
    ) {
      learningState = "RETAINED_OVER_TIME";
      retentionUncertainty = 0.08;
      nextIntervalDays = MASTERY_RETENTION_CONFIG.retainedRetrievalDays;
      explanation =
        "Independent delayed retrieval confirmed durable understanding; next check scheduled in 10 days.";
    } else {
      learningState = "DEMONSTRATED_INDEPENDENTLY";
      retentionUncertainty = 0.14;
      nextIntervalDays =
        independentCorrectCount >= 2
          ? MASTERY_RETENTION_CONFIG.secondRetrievalDays
          : MASTERY_RETENTION_CONFIG.firstRetrievalDays;
      explanation =
        "Answered correctly and followed the class method independently; spaced retrieval check scheduled.";
    }
  } else if (isAssistedCorrect) {
    // Assisted correct NEVER promotes to DEMONSTRATED_INDEPENDENTLY
    if (
      prev.currentLearningState !== "DEMONSTRATED_INDEPENDENTLY" &&
      prev.currentLearningState !== "RETAINED_OVER_TIME"
    ) {
      learningState = "DEMONSTRATED_WITH_ASSISTANCE";
    }
    retentionUncertainty = Number(
      Math.max(0.22, prev.currentUncertainty - 0.04).toFixed(3)
    );
    nextIntervalDays = 1;
    explanation =
      "Completed correctly with hints/assistance; an unassisted fresh question is still needed for independent mastery.";
  } else {
    learningState = evidenceCount <= 1 ? "INTRODUCED" : "DEVELOPING";
    retentionUncertainty = Number(
      Math.min(0.85, prev.currentUncertainty + 0.08).toFixed(3)
    );
    nextIntervalDays = 1;
    explanation =
      "Error or method gap observed; targeted practice and strategy adaptation recommended.";
  }

  const nextRetrievalDueAt = new Date(
    evidence.evaluatedAt.getTime() + nextIntervalDays * msPerDay
  );

  return {
    masteryLevel,
    learningState,
    retentionUncertainty,
    evidenceCount,
    independentCorrectCount,
    assistedCorrectCount,
    lastRecalledAt,
    nextRetrievalDueAt,
    explanation,
  };
}
