import {
  evaluateStudentAnswer,
  findPracticeQuestion,
  type PracticeQuestionSpec,
} from "@/modules/tutor/answer-evaluator";

export type EngagementModality =
  | "partial_workings"
  | "verbal_explanation"
  | "typed_attempt"
  | "concept_identification"
  | "diagram_interaction"
  | "paper_photo";

export type AssistanceLevel =
  | "NONE"
  | "NUDGE"
  | "GUIDED_SCAFFOLD"
  | "WORKED_ANALOGUE";

export type WorkingsReviewCategory =
  | "CORRECT_ANSWER_AND_METHOD"
  | "CORRECT_ANSWER_UNSUPPORTED_METHOD"
  | "CORRECT_METHOD_ARITHMETIC_ERROR"
  | "CONCEPTUAL_MISUNDERSTANDING"
  | "INCOMPLETE_WORKINGS"
  | "UNCLEAR_HANDWRITING";

export interface HintSessionState {
  studentProfileId: string;
  questionId: string;
  hintTierDelivered: number; // 0 = none, 1 = nudge, 2 = guided scaffold, 3 = analogous example
  engagementCountSinceLastHint: number;
  modalitiesUsed: EngagementModality[];
  totalHintsDelivered: number;
  assistanceLevel: AssistanceLevel;
  updatedAt: number;
}

export interface ProgressiveHintRequest {
  studentProfileId: string;
  questionId: string;
  engagementModality?: EngagementModality;
  engagementEvidence?: string;
  accessibilityScaffolding?: boolean;
}

export interface ProgressiveHintResponse {
  questionId: string;
  status: "DELIVERED" | "ENGAGEMENT_REQUIRED";
  hintTier: number;
  assistanceLevel: AssistanceLevel;
  message: string;
  workedAnalogueLines?: string[];
  requiresFreshIndependentPractice: boolean;
  totalHintsDelivered: number;
}

export interface VerifiedStepHighlight {
  stepLabel: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WorkingsSubmissionInput {
  studentProfileId: string;
  questionId: string;
  subject: "mathematics" | "english";
  submissionModality: "paper_photo" | "typed" | "digital_canvas" | "voice_transcript";
  extractedWorkingsText: string;
  imageConfidence?: number; // 0..1 for photographed workings
  verifiedStepCoordinates?: VerifiedStepHighlight[];
  isAssessedSchoolwork?: boolean;
}

export interface WorkingsReviewResult {
  questionId: string;
  category: WorkingsReviewCategory;
  performanceMode: "INDEPENDENT" | "ASSISTED";
  assistanceLevel: AssistanceLevel;
  methodCompliant: boolean;
  clarificationRequired: boolean;
  feedbackText: string;
  nextStepSuggestion: string;
  verifiedHighlights: VerifiedStepHighlight[];
  masteryCapNormalized: number;
}

// Server-side per-(studentProfileId, questionId) hint state store.
// Prevents UI reload or modality switching from bypassing hint progression.
const hintStateStore = new Map<string, HintSessionState>();

function stateKey(studentProfileId: string, questionId: string): string {
  return `${studentProfileId}::${questionId}`;
}

export function getHintState(
  studentProfileId: string,
  questionId: string
): HintSessionState {
  const key = stateKey(studentProfileId, questionId);
  const existing = hintStateStore.get(key);
  if (existing) return existing;

  const initial: HintSessionState = {
    studentProfileId,
    questionId,
    hintTierDelivered: 0,
    engagementCountSinceLastHint: 0,
    modalitiesUsed: [],
    totalHintsDelivered: 0,
    assistanceLevel: "NONE",
    updatedAt: Date.now(),
  };
  hintStateStore.set(key, initial);
  return initial;
}

export function resetHintStateForTesting(
  studentProfileId?: string,
  questionId?: string
): void {
  if (studentProfileId && questionId) {
    hintStateStore.delete(stateKey(studentProfileId, questionId));
    return;
  }
  hintStateStore.clear();
}

export function recordStudentEngagement(input: {
  studentProfileId: string;
  questionId: string;
  modality: EngagementModality;
  evidenceText?: string;
}): HintSessionState {
  const state = getHintState(input.studentProfileId, input.questionId);
  const meaningful =
    input.modality === "diagram_interaction" ||
    input.modality === "paper_photo" ||
    Boolean(input.evidenceText && input.evidenceText.trim().length >= 3);

  if (meaningful) {
    state.engagementCountSinceLastHint += 1;
    if (!state.modalitiesUsed.includes(input.modality)) {
      state.modalitiesUsed.push(input.modality);
    }
    state.updatedAt = Date.now();
  }
  return state;
}

interface QuestionHintContent {
  nudge: string;
  guidedScaffold: string;
  workedAnalogue: string[];
}

const QUESTION_HINTS: Record<string, QuestionHintContent> = {
  "maths-3-8-decimal-pct": {
    nudge:
      "Remember what a fraction bar means: top number divided by bottom number. Start by setting up 3 ÷ 8 on paper.",
    guidedScaffold:
      "8 doesn't go into 3, so write 0. and think of 3.000. How many times does 8 go into 30, and what remainder carries over?",
    workedAnalogue: [
      "Similar worked example: Write 1/4 as a decimal and a percentage.",
      "Step 1: Divide numerator by denominator -> 1 ÷ 4 = 0.25.",
      "Step 2: Multiply the decimal by 100 -> 0.25 × 100 = 25.",
      "Step 3: Add the percentage sign -> 25%. Now try 3/8 on your own paper.",
    ],
  },
  "english-lost-photograph": {
    nudge:
      "Look closely at the sentence describing what is in the photograph. Which details make the beach sound warm or memorable?",
    guidedScaffold:
      "Pick one exact phrase from the passage (such as what the people are doing or what is on the dunes) and explain in your own words how it makes the reader feel.",
    workedAnalogue: [
      "Similar example: 'The harbour glowed with steady amber light.'",
      "Evidence: 'steady amber light'.",
      "Explanation: The word 'steady' makes the harbour feel safe and welcoming. Now choose your own phrase from The Lost Photograph.",
    ],
  },
};

function getHintContent(questionId: string): QuestionHintContent {
  if (QUESTION_HINTS[questionId]) return QUESTION_HINTS[questionId];

  const spec: PracticeQuestionSpec = findPracticeQuestion(questionId);
  return {
    nudge: `Start with the very first step of ${spec.requiredTeacherMethod}. Write down what you know from the question before calculating.`,
    guidedScaffold: `Check your intermediate step using ${spec.requiredTeacherMethod} — keep each step visible on paper so we can check your method together.`,
    workedAnalogue:
      spec.workedExampleLines.length > 0
        ? [
            ...spec.workedExampleLines,
            "Now try your own question independently using the same method.",
          ]
        : [
            `Let's walk through a similar example using ${spec.requiredTeacherMethod}, then return to a fresh independent attempt.`,
          ],
  };
}

/**
 * Server-enforced progressive hint delivery.
 * - Tier 1: gentle nudge (never reveals answer).
 * - Tier 2+: requires meaningful engagement first (unless accessibilityScaffolding is active).
 * - Tier 3: switches approach / shows parallel worked analogue (never completes assessed work)
 *   and flags that fresh independent practice is needed.
 */
export function requestProgressiveHint(
  input: ProgressiveHintRequest
): ProgressiveHintResponse {
  const state = getHintState(input.studentProfileId, input.questionId);
  const content = getHintContent(input.questionId);

  if (input.engagementModality) {
    recordStudentEngagement({
      studentProfileId: input.studentProfileId,
      questionId: input.questionId,
      modality: input.engagementModality,
      evidenceText: input.engagementEvidence,
    });
  }

  // Tier 1 — Always allow an initial gentle nudge without revealing the answer
  if (state.hintTierDelivered === 0) {
    state.hintTierDelivered = 1;
    state.totalHintsDelivered += 1;
    state.engagementCountSinceLastHint = 0;
    state.assistanceLevel = "NUDGE";
    state.updatedAt = Date.now();

    return {
      questionId: input.questionId,
      status: "DELIVERED",
      hintTier: 1,
      assistanceLevel: "NUDGE",
      message: content.nudge,
      requiresFreshIndependentPractice: false,
      totalHintsDelivered: state.totalHintsDelivered,
    };
  }

  // Gate escalation unless student demonstrated meaningful engagement or needs accessibility scaffolding
  const hasEngagement =
    state.engagementCountSinceLastHint > 0 || Boolean(input.accessibilityScaffolding);

  if (!hasEngagement) {
    return {
      questionId: input.questionId,
      status: "ENGAGEMENT_REQUIRED",
      hintTier: state.hintTierDelivered,
      assistanceLevel: state.assistanceLevel,
      message:
        "Before I give you another clue, show me what you've figured out so far — you can photograph a step on paper, type a thought, speak aloud, or try the diagram.",
      requiresFreshIndependentPractice: false,
      totalHintsDelivered: state.totalHintsDelivered,
    };
  }

  // Tier 2 — Specific guided scaffold
  if (state.hintTierDelivered === 1) {
    state.hintTierDelivered = 2;
    state.totalHintsDelivered += 1;
    state.engagementCountSinceLastHint = 0;
    state.assistanceLevel = "GUIDED_SCAFFOLD";
    state.updatedAt = Date.now();

    return {
      questionId: input.questionId,
      status: "DELIVERED",
      hintTier: 2,
      assistanceLevel: "GUIDED_SCAFFOLD",
      message: content.guidedScaffold,
      requiresFreshIndependentPractice: true,
      totalHintsDelivered: state.totalHintsDelivered,
    };
  }

  // Tier 3 — Change teaching approach / show analogous worked example (never give away the assessed answer)
  state.hintTierDelivered = 3;
  state.totalHintsDelivered += 1;
  state.engagementCountSinceLastHint = 0;
  state.assistanceLevel = "WORKED_ANALOGUE";
  state.updatedAt = Date.now();

  return {
    questionId: input.questionId,
    status: "DELIVERED",
    hintTier: 3,
    assistanceLevel: "WORKED_ANALOGUE",
    message:
      "Let's try a different way with a similar example instead of giving away this answer. Follow the steps below, then have another fresh go on paper.",
    workedAnalogueLines: content.workedAnalogue,
    requiresFreshIndependentPractice: true,
    totalHintsDelivered: state.totalHintsDelivered,
  };
}

/**
 * Paper-first method-aware workings review.
 * Distinguishes process, intermediate steps, final answer, handwriting clarity,
 * and assisted vs independent understanding.
 */
export function evaluateWorkingsSubmission(
  input: WorkingsSubmissionInput
): WorkingsReviewResult {
  const state = getHintState(input.studentProfileId, input.questionId);
  const performanceMode: "INDEPENDENT" | "ASSISTED" =
    state.totalHintsDelivered > 0 ? "ASSISTED" : "INDEPENDENT";

  // Record this submission as meaningful engagement for future hint progression
  recordStudentEngagement({
    studentProfileId: input.studentProfileId,
    questionId: input.questionId,
    modality:
      input.submissionModality === "paper_photo"
        ? "paper_photo"
        : input.submissionModality === "voice_transcript"
        ? "verbal_explanation"
        : "partial_workings",
    evidenceText: input.extractedWorkingsText,
  });

  // Never fabricate image highlights; only echo verified coordinates explicitly provided
  const verifiedHighlights = Array.isArray(input.verifiedStepCoordinates)
    ? input.verifiedStepCoordinates
    : [];

  const text = input.extractedWorkingsText.trim();
  const lower = text.toLowerCase();

  // 1. Unclear / ambiguous handwriting on photographed work — ask to clarify, never guess
  if (
    input.submissionModality === "paper_photo" &&
    ((typeof input.imageConfidence === "number" && input.imageConfidence < 0.72) ||
      /\b(blurry|unclear|illegible|unreadable|\?\?\?)\b/i.test(lower))
  ) {
    return {
      questionId: input.questionId,
      category: "UNCLEAR_HANDWRITING",
      performanceMode,
      assistanceLevel: state.assistanceLevel,
      methodCompliant: false,
      clarificationRequired: true,
      feedbackText:
        "I couldn't read part of the handwriting clearly enough to check your method accurately. Could you retake the photo in bright light or type what you wrote for that line?",
      nextStepSuggestion: "Retake photo or clarify the unclear step",
      verifiedHighlights: [],
      masteryCapNormalized: 0,
    };
  }

  // 2. Incomplete workings
  if (text.length < 3 || /^(idk|not sure|stuck|\?+)$/i.test(lower)) {
    return {
      questionId: input.questionId,
      category: "INCOMPLETE_WORKINGS",
      performanceMode,
      assistanceLevel: state.assistanceLevel,
      methodCompliant: false,
      clarificationRequired: true,
      feedbackText:
        "It looks like your workings are just getting started. Write down the first step on paper or ask for a gentle nudge so we can look at your reasoning together.",
      nextStepSuggestion: "Add your opening step or request a hint",
      verifiedHighlights,
      masteryCapNormalized: 0,
    };
  }

  // 3. Dedicated evaluation for the approved Maths reference question: Write 3/8 as a decimal and percentage
  if (input.questionId === "maths-3-8-decimal-pct") {
    const hasDecimal = /0\.375|\b\.375\b/.test(lower);
    const hasPct = /37\.5\s*%?/.test(lower);
    const hasDivisionStep = /(3\s*(?:÷|\/|divided by)\s*8|8\s*\)\s*3|long division|0\.375\s*(?:×|x|\*)\s*100)/.test(
      lower
    );
    const hasArithmeticSlip =
      hasDivisionStep &&
      (/0\.365|0\.385|0\.37\b|37%|38\.5%|3\.75%/.test(lower) ||
        (hasDecimal && !hasPct && /3\.75|375%/.test(lower)));
    const hasConceptualMisconception =
      /\b3\.8\b|\b0\.38\b|\b38%\b|\b3\s*\+\s*8\b|\b8\s*(?:÷|\/)\s*3\b/.test(lower);

    if (hasConceptualMisconception) {
      return {
        questionId: input.questionId,
        category: "CONCEPTUAL_MISUNDERSTANDING",
        performanceMode,
        assistanceLevel: state.assistanceLevel,
        methodCompliant: false,
        clarificationRequired: false,
        feedbackText:
          "Careful: 3/8 is not 0.38 or 3.8, and we divide the numerator (3) by the denominator (8), not the other way around. Try setting up 3 ÷ 8 step by step.",
        nextStepSuggestion: "Revisit the Understand diagram and try 3 ÷ 8 again",
        verifiedHighlights,
        masteryCapNormalized: 0.2,
      };
    }

    if (hasArithmeticSlip) {
      return {
        questionId: input.questionId,
        category: "CORRECT_METHOD_ARITHMETIC_ERROR",
        performanceMode,
        assistanceLevel: state.assistanceLevel,
        methodCompliant: true,
        clarificationRequired: false,
        feedbackText:
          "Your method is spot-on — dividing 3 by 8 and multiplying the decimal by 100 is exactly right. Double-check the arithmetic in your division or × 100 step.",
        nextStepSuggestion: "Check your arithmetic step on paper",
        verifiedHighlights,
        masteryCapNormalized: 0.6,
      };
    }

    if (hasDecimal && hasPct && !hasDivisionStep) {
      return {
        questionId: input.questionId,
        category: "CORRECT_ANSWER_UNSUPPORTED_METHOD",
        performanceMode,
        assistanceLevel: state.assistanceLevel,
        methodCompliant: false,
        clarificationRequired: false,
        feedbackText:
          "0.375 and 37.5% are right, but I can't see your working steps yet. Show 3 ÷ 8 = 0.375 and 0.375 × 100 = 37.5% so we know the method is solid.",
        nextStepSuggestion: "Add your division and × 100 steps",
        verifiedHighlights,
        masteryCapNormalized: 0.55,
      };
    }

    if (hasDecimal && hasPct && hasDivisionStep) {
      const cap = performanceMode === "INDEPENDENT" ? 1.0 : 0.72;
      return {
        questionId: input.questionId,
        category: "CORRECT_ANSWER_AND_METHOD",
        performanceMode,
        assistanceLevel: state.assistanceLevel,
        methodCompliant: true,
        clarificationRequired: false,
        feedbackText:
          performanceMode === "INDEPENDENT"
            ? "Great work — your division (3 ÷ 8 = 0.375), × 100 step, and 37.5% answer are all clear and independent."
            : "Well done showing both steps clearly (3 ÷ 8 = 0.375 and 37.5%). Because you used a hint on this one, let's try one fresh fraction independently next.",
        nextStepSuggestion:
          performanceMode === "INDEPENDENT"
            ? "Ready for the next topic"
            : "Try a fresh independent fraction",
        verifiedHighlights,
        masteryCapNormalized: cap,
      };
    }

    const hasAnyMathAttempt = hasDecimal || hasPct || hasDivisionStep || /\d/.test(lower);
    return {
      questionId: input.questionId,
      category: "INCOMPLETE_WORKINGS",
      performanceMode,
      assistanceLevel: state.assistanceLevel,
      methodCompliant: hasDivisionStep,
      clarificationRequired: !hasAnyMathAttempt,
      feedbackText: hasAnyMathAttempt
        ? "You've made a start on the numbers — next, write out both your division step (3 ÷ 8) and your × 100 step on paper so we can check your reasoning."
        : "No worries if you're not sure where to begin yet. Tell me which part feels unclear, or we can walk through a quick simpler example like 1/4 first.",
      nextStepSuggestion: "Complete both the decimal and percentage steps",
      verifiedHighlights,
      masteryCapNormalized: 0.35,
    };
  }

  // 4. English reading comprehension — multiple valid interpretations accepted when backed by text evidence
  if (input.subject === "english") {
    const citesTextEvidence =
      /(wooden house|dunes|laughing|sun|never seen|attic|old photograph|know more)/i.test(
        lower
      );
    const explainsEffect =
      /(special|warm|happy|mysterious|curious|welcoming|alive|joy|wonder|feeling|shows|makes|because)/i.test(
        lower
      );

    if (citesTextEvidence && explainsEffect) {
      const cap = performanceMode === "INDEPENDENT" ? 0.95 : 0.7;
      return {
        questionId: input.questionId,
        category: "CORRECT_ANSWER_AND_METHOD",
        performanceMode,
        assistanceLevel: state.assistanceLevel,
        methodCompliant: true,
        clarificationRequired: false,
        feedbackText:
          performanceMode === "INDEPENDENT"
            ? "Strong reading — you picked specific evidence from the passage and explained how it makes the beach feel special. There are multiple valid ways to interpret this passage, and your reasoning is well supported."
            : "Nice work linking evidence from the passage to your explanation with a hint. Let's try finding evidence for a fresh question on your own next.",
        nextStepSuggestion: "Continue to the next question",
        verifiedHighlights,
        masteryCapNormalized: cap,
      };
    }

    if (explainsEffect && !citesTextEvidence) {
      return {
        questionId: input.questionId,
        category: "CORRECT_ANSWER_UNSUPPORTED_METHOD",
        performanceMode,
        assistanceLevel: state.assistanceLevel,
        methodCompliant: false,
        clarificationRequired: false,
        feedbackText:
          "You have a thoughtful idea about how the beach feels — now point to a specific phrase from the passage (try clicking a sentence to highlight it) to back up your interpretation.",
        nextStepSuggestion: "Add a short quote or detail from the passage",
        verifiedHighlights,
        masteryCapNormalized: 0.5,
      };
    }

    return {
      questionId: input.questionId,
      category: "INCOMPLETE_WORKINGS",
      performanceMode,
      assistanceLevel: state.assistanceLevel,
      methodCompliant: false,
      clarificationRequired: false,
      feedbackText:
        "Good start. Choose a detail from the passage that stands out to you and explain in a sentence why it makes the beach feel special.",
      nextStepSuggestion: "Connect your detail to how the reader feels",
      verifiedHighlights,
      masteryCapNormalized: 0.35,
    };
  }

  // 5. Fallback to existing deterministic curriculum answer evaluator for all Vault 1 questions
  const spec = findPracticeQuestion(input.questionId);
  const evalResult = evaluateStudentAnswer({
    question: spec,
    studentAnswer: text,
    hintsUsed: state.totalHintsDelivered,
  });

  const categoryMap: Record<typeof evalResult.verdict, WorkingsReviewCategory> = {
    CORRECT: "CORRECT_ANSWER_AND_METHOD",
    CORRECT_WITH_WRONG_WORKING: "CORRECT_ANSWER_UNSUPPORTED_METHOD",
    PROHIBITED_METHOD: "CORRECT_ANSWER_UNSUPPORTED_METHOD",
    PARTIALLY_CORRECT: "CONCEPTUAL_MISUNDERSTANDING",
    INCORRECT: "CORRECT_METHOD_ARITHMETIC_ERROR",
    AMBIGUOUS: "INCOMPLETE_WORKINGS",
    UNABLE_TO_EVALUATE: "INCOMPLETE_WORKINGS",
  };

  return {
    questionId: input.questionId,
    category: categoryMap[evalResult.verdict],
    performanceMode: evalResult.performanceMode,
    assistanceLevel: state.assistanceLevel,
    methodCompliant: evalResult.methodCompliant,
    clarificationRequired: evalResult.verdict === "AMBIGUOUS",
    feedbackText: evalResult.feedbackText,
    nextStepSuggestion:
      evalResult.recommendedNextAction === "ADVANCE_INDEPENDENT_PRACTICE"
        ? "Continue to independent practice"
        : "Revise your steps using your teacher's method",
    verifiedHighlights,
    masteryCapNormalized: evalResult.scoreNormalized,
  };
}
