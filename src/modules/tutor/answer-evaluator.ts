import type { EducationalStage } from "@prisma/client";

/**
 * MODULE: Educational Accuracy & Structured Answer Evaluation (Section 9)
 * ============================================================================
 * Distinguishes all 7 required correctness / method states:
 *   1. CORRECT
 *   2. PARTIALLY_CORRECT
 *   3. INCORRECT
 *   4. CORRECT_WITH_WRONG_WORKING
 *   5. PROHIBITED_METHOD
 *   6. AMBIGUOUS
 *   7. UNABLE_TO_EVALUATE
 *
 * Never executes arbitrary student or AI code. Uses pure deterministic string
 * and numeric verification for supported mathematics items, and rubric-based
 * uncertainty flagging for open-ended items. Never invents marks or teacher
 * approval.
 */

export type AnswerEvaluationVerdict =
  | "CORRECT"
  | "PARTIALLY_CORRECT"
  | "INCORRECT"
  | "CORRECT_WITH_WRONG_WORKING"
  | "PROHIBITED_METHOD"
  | "AMBIGUOUS"
  | "UNABLE_TO_EVALUATE";

export type PerformanceMode = "INDEPENDENT" | "ASSISTED";

export interface PracticeQuestionSpec {
  id: string;
  stage: EducationalStage;
  topicKey: string;
  topicTitle: string;
  prompt: string;
  difficulty: "FOUNDATION" | "STANDARD" | "EXTENDED";
  questionKind: "DETERMINISTIC_MATH" | "RUBRIC_OPEN_ENDED";
  requiredTeacherMethod: string;
  expectedFinalAnswer: string;
  acceptedAnswerAliases: string[];
  requiredWorkingTokens: string[];
  prohibitedMethodMarkers: string[];
  commonMisconceptions: Array<{
    pattern: RegExp;
    category: string;
    feedback: string;
  }>;
  workedExampleLines: string[];
}

export interface AnswerEvaluationResult {
  questionId: string;
  verdict: AnswerEvaluationVerdict;
  methodCompliant: boolean;
  performanceMode: PerformanceMode;
  hintsUsed: number;
  misconceptionCategory: string | null;
  confidence: number;
  feedbackText: string;
  scoreNormalized: number; // 0..1 (capped when ASSISTED so it never equals independent mastery)
  recommendedNextAction:
    | "ADVANCE_INDEPENDENT_PRACTICE"
    | "RETRY_WITH_METHOD_WORKING"
    | "SHOW_WORKED_EXAMPLE"
    | "REQUEST_CLARIFICATION"
    | "HUMAN_OR_TEACHER_REVIEW";
}

/**
 * Curated synthetic practice questions covering:
 * - NZ Year 7 Mathematics Revision Booklet (Fractions, Discounts, Coordinates,
 *   Probability, Long Division)
 * - Secondary (NCEA Level 1 Quadratics & Chemistry)
 * - University (Linear Algebra II Eigenvalues)
 */
export const SYNTHETIC_PRACTICE_QUESTIONS: readonly PracticeQuestionSpec[] =
  Object.freeze([
    {
      id: "nz-y7-frac-1",
      stage: "PRIMARY",
      topicKey: "fractions",
      topicTitle: "Fractions and Equivalent Fractions",
      prompt:
        "Calculate 3/4 + 1/8 using the Common Denominator Equivalence Table. Show your converted fraction step.",
      difficulty: "STANDARD",
      questionKind: "DETERMINISTIC_MATH",
      requiredTeacherMethod: "Common Denominator Equivalence Table",
      expectedFinalAnswer: "7/8",
      acceptedAnswerAliases: ["7/8", "7 / 8"],
      requiredWorkingTokens: ["6/8", "6 / 8"],
      prohibitedMethodMarkers: ["0.75", "0.125", "0.875", "calculator"],
      commonMisconceptions: [
        {
          pattern: /\b4\s*\/\s*12\b|\b1\s*\/\s*3\b/,
          category: "added-denominators-directly",
          feedback:
            "It looks like the denominators (4 and 8) were added together. First convert 3/4 into eighths (6/8), then add only the numerators.",
        },
      ],
      workedExampleLines: [
        "Parallel example: 2/3 + 1/6",
        "Step 1: Convert 2/3 to sixths -> 4/6.",
        "Step 2: Add numerators: 4/6 + 1/6 = 5/6.",
      ],
    },
    {
      id: "nz-y7-pct-1",
      stage: "PRIMARY",
      topicKey: "percentages",
      topicTitle: "Percentages and Discounts",
      prompt:
        "An $80 raincoat has a 15% discount. Find the sale price using the 10% Benchmark Chunking Method (show 10% and 5%).",
      difficulty: "STANDARD",
      questionKind: "DETERMINISTIC_MATH",
      requiredTeacherMethod: "10% Benchmark Chunking Method",
      expectedFinalAnswer: "$68",
      acceptedAnswerAliases: ["$68", "68", "68 dollars", "$68.00"],
      requiredWorkingTokens: ["8", "4", "12"],
      prohibitedMethodMarkers: ["0.85", "* 0.85", "x 0.85"],
      commonMisconceptions: [
        {
          pattern: /\b12\b(?!.*68)/,
          category: "stopped-at-discount-amount",
          feedback:
            "You found the discount ($12) correctly! Remember the final step: subtract $12 from the original $80 price to find the sale price.",
        },
      ],
      workedExampleLines: [
        "Parallel example: 25% off $60",
        "Step 1: 10% = $6, so 20% = $12 and 5% = $3.",
        "Step 2: Discount = $15 -> Sale price = $60 - $15 = $45.",
      ],
    },
    {
      id: "nz-y7-coord-1",
      stage: "PRIMARY",
      topicKey: "coordinates",
      topicTitle: "Coordinates and Grid Positions",
      prompt:
        "Starting at (2, 2), move 3 units East and 2 units North. Write the new ordered pair (x, y).",
      difficulty: "FOUNDATION",
      questionKind: "DETERMINISTIC_MATH",
      requiredTeacherMethod: "Along-the-Corridor then Up-the-Stairs (x, y) Convention",
      expectedFinalAnswer: "(5, 4)",
      acceptedAnswerAliases: ["(5, 4)", "(5,4)"],
      requiredWorkingTokens: ["5", "4"],
      prohibitedMethodMarkers: [],
      commonMisconceptions: [
        {
          pattern: /\(\s*4\s*,\s*5\s*\)/,
          category: "swapped-x-and-y-coordinates",
          feedback:
            "Almost there—check the order! Write horizontal (East/x) first and vertical (North/y) second: (2 + 3, 2 + 2).",
        },
      ],
      workedExampleLines: [
        "Step 1: Add East movement to x (horizontal).",
        "Step 2: Add North movement to y (vertical) and write (x, y).",
      ],
    },
    {
      id: "nz-y7-prob-1",
      stage: "PRIMARY",
      topicKey: "probability",
      topicTitle: "Probability and Sample Space",
      prompt:
        "A bag has 3 green, 2 red, and 5 blue marbles. State the total sample space and find P(blue) as a simplified fraction.",
      difficulty: "STANDARD",
      questionKind: "DETERMINISTIC_MATH",
      requiredTeacherMethod: "Sample Space Listing before Fraction Calculation",
      expectedFinalAnswer: "1/2",
      acceptedAnswerAliases: ["1/2", "1 / 2"],
      requiredWorkingTokens: ["10", "5/10"],
      prohibitedMethodMarkers: [],
      commonMisconceptions: [
        {
          pattern: /\b5\s*\/\s*10\b(?!.*1\s*\/\s*2)/,
          category: "unsimplified-probability-fraction",
          feedback:
            "5/10 is right for the raw count! Now simplify 5/10 by dividing numerator and denominator by 5.",
        },
      ],
      workedExampleLines: [
        "Step 1: Total outcomes = 3 + 2 + 5 = 10.",
        "Step 2: P(blue) = 5/10 = 1/2.",
      ],
    },
    {
      id: "nz-y7-div-1",
      stage: "PRIMARY",
      topicKey: "long-division",
      topicTitle: "Standard Long Division",
      prompt:
        "Calculate 529 / 4 using Standard Long Division (Divide-Multiply-Subtract-Bring Down). Show subtraction steps and remainder.",
      difficulty: "EXTENDED",
      questionKind: "DETERMINISTIC_MATH",
      requiredTeacherMethod:
        "Standard Long Division (Divide-Multiply-Subtract-Bring Down)",
      expectedFinalAnswer: "132 R 1",
      acceptedAnswerAliases: ["132 r 1", "132 r1", "132 remainder 1", "132 1/4"],
      requiredWorkingTokens: ["12", "9"],
      prohibitedMethodMarkers: ["mental estimation", "guessed", "calculator"],
      commonMisconceptions: [
        {
          pattern: /\b132\b(?!.*(r\s*1|remainder\s*1|1\/4))/i,
          category: "omitted-remainder",
          feedback:
            "132 is the whole-number quotient, but check the final subtraction (9 - 8). Include the remainder clearly as R 1.",
        },
      ],
      workedExampleLines: [
        "Parallel example: 437 / 3",
        "Step 1: 4 / 3 = 1 (rem 1), bring down 3 -> 13.",
        "Step 2: 13 / 3 = 4 (rem 1), bring down 7 -> 17 -> 5 R 2. Answer: 145 R 2.",
      ],
    },
    {
      id: "sec-ncea-quad-1",
      stage: "SECONDARY",
      topicKey: "quadratics",
      topicTitle: "Factorise Non-Monic Quadratics (NCEA Level 1)",
      prompt:
        "Factorise 2x^2 + 7x + 3 using the ac-product splitting (grouping) method. Show the split middle term.",
      difficulty: "STANDARD",
      questionKind: "DETERMINISTIC_MATH",
      requiredTeacherMethod: "Splitting the middle term (grouping)",
      expectedFinalAnswer: "(2x + 1)(x + 3)",
      acceptedAnswerAliases: [
        "(2x + 1)(x + 3)",
        "(2x+1)(x+3)",
        "(x + 3)(2x + 1)",
        "(x+3)(2x+1)",
      ],
      requiredWorkingTokens: ["6x", "1x", "x"],
      prohibitedMethodMarkers: ["quadratic formula", "calculator solver"],
      commonMisconceptions: [
        {
          pattern: /\(2x\s*\+\s*3\)\(x\s*\+\s*1\)/i,
          category: "incorrect-factor-pair-grouping",
          feedback:
            "Check by expanding (2x + 3)(x + 1): that gives 2x^2 + 5x + 3 instead of 7x. Split 7x into 6x + x first, then group.",
        },
      ],
      workedExampleLines: [
        "Step 1: Compute ac = 2 * 3 = 6; find factors of 6 summing to 7 -> 6 and 1.",
        "Step 2: Rewrite as 2x^2 + 6x + x + 3 = 2x(x + 3) + 1(x + 3) = (2x + 1)(x + 3).",
      ],
    },
    {
      id: "uni-linalg-eig-1",
      stage: "UNIVERSITY",
      topicKey: "eigenvalues",
      topicTitle: "Eigenvalues & Characteristic Polynomial (MATH2010)",
      prompt:
        "Find the eigenvalues of the 2x2 diagonal-block matrix A = [[3, 1], [0, 5]] using det(A - lambda I) = 0.",
      difficulty: "STANDARD",
      questionKind: "DETERMINISTIC_MATH",
      requiredTeacherMethod: "Characteristic polynomial det(A - lambda I) = 0",
      expectedFinalAnswer: "3 and 5",
      acceptedAnswerAliases: ["3 and 5", "3, 5", "5, 3", "lambda = 3, 5", "λ = 3, 5"],
      requiredWorkingTokens: ["(3 -", "(3-", "det"],
      prohibitedMethodMarkers: ["matlab", "numpy", "wolfram"],
      commonMisconceptions: [
        {
          pattern: /\b-3\b.*\b-5\b/,
          category: "sign-error-characteristic-roots",
          feedback:
            "Check the signs when solving (3 - lambda)(5 - lambda) = 0: setting each factor to zero gives positive eigenvalues 3 and 5.",
        },
      ],
      workedExampleLines: [
        "Step 1: Form A - lambda I = [[3 - lambda, 1], [0, 5 - lambda]].",
        "Step 2: det(A - lambda I) = (3 - lambda)(5 - lambda) = 0 -> lambda = 3, 5.",
      ],
    },
    {
      id: "sec-eng-rubric-1",
      stage: "SECONDARY",
      topicKey: "analytical-paragraph",
      topicTitle: "Analytical Paragraph Structure (Open-Ended Rubric)",
      prompt:
        "Draft a brief Claim-Evidence-Technique-Impact sentence explaining how contrast highlights tension in an unseen text.",
      difficulty: "STANDARD",
      questionKind: "RUBRIC_OPEN_ENDED",
      requiredTeacherMethod: "Claim-Evidence-Technique-Impact paragraph structure",
      expectedFinalAnswer: "Rubric-evaluated response",
      acceptedAnswerAliases: [],
      requiredWorkingTokens: [],
      prohibitedMethodMarkers: [],
      commonMisconceptions: [],
      workedExampleLines: [
        "Claim: State the author's main idea.",
        "Evidence & Technique: Embed a short phrase and name the technique.",
        "Impact: Explain how it affects the reader.",
      ],
    },
  ]);

export function findPracticeQuestion(
  questionId?: string,
  stage?: EducationalStage
): PracticeQuestionSpec {
  if (questionId) {
    const exact = SYNTHETIC_PRACTICE_QUESTIONS.find((q) => q.id === questionId);
    if (exact) return exact;
  }
  if (stage) {
    const byStage = SYNTHETIC_PRACTICE_QUESTIONS.find((q) => q.stage === stage);
    if (byStage) return byStage;
  }
  return SYNTHETIC_PRACTICE_QUESTIONS[0];
}

export function evaluateStudentAnswer(input: {
  question: PracticeQuestionSpec;
  studentAnswer: string;
  hintsUsed: number;
}): AnswerEvaluationResult {
  const raw = input.studentAnswer.trim();
  const lower = raw.toLowerCase();
  const performanceMode: PerformanceMode =
    input.hintsUsed > 0 ? "ASSISTED" : "INDEPENDENT";

  // 1. Ambiguous / empty-effort input
  if (raw.length < 2 || /^(idk|not sure|\?+|maybe)$/i.test(raw)) {
    return {
      questionId: input.question.id,
      verdict: "AMBIGUOUS",
      methodCompliant: false,
      performanceMode,
      hintsUsed: input.hintsUsed,
      misconceptionCategory: null,
      confidence: 0.9,
      feedbackText:
        "No problem at all—let's take one small step together. Try writing just the opening step or press Hint.",
      scoreNormalized: 0,
      recommendedNextAction: "REQUEST_CLARIFICATION",
    };
  }

  // 2. Open-ended rubric question — honestly flag uncertainty, never invent marks
  if (input.question.questionKind === "RUBRIC_OPEN_ENDED") {
    return {
      questionId: input.question.id,
      verdict: "UNABLE_TO_EVALUATE",
      methodCompliant: true,
      performanceMode,
      hintsUsed: input.hintsUsed,
      misconceptionCategory: null,
      confidence: 0.35,
      feedbackText:
        "Open-ended writing requires rubric review and cannot be deterministically marked in Phase 3A. Check that your draft includes a clear Claim, brief Evidence, named Technique, and Impact—Studdzi does not invent marks or teacher approval.",
      scoreNormalized: 0.5,
      recommendedNextAction: "HUMAN_OR_TEACHER_REVIEW",
    };
  }

  // 3. Check prohibited method markers first
  const prohibitedHit = input.question.prohibitedMethodMarkers.find((m) =>
    lower.includes(m.toLowerCase())
  );
  const answerMatches = input.question.acceptedAnswerAliases.some((alias) =>
    lower.includes(alias.toLowerCase())
  );

  if (prohibitedHit) {
    return {
      questionId: input.question.id,
      verdict: "PROHIBITED_METHOD",
      methodCompliant: false,
      performanceMode,
      hintsUsed: input.hintsUsed,
      misconceptionCategory: "prohibited-assessment-method",
      confidence: 0.95,
      feedbackText: answerMatches
        ? `Your final value is right, but your teacher's instructions do not allow "${prohibitedHit}" here. Please re-work it using ${input.question.requiredTeacherMethod} so you receive full method marks.`
        : `Your teacher's instructions do not allow "${prohibitedHit}" for this assessment. Let's use ${input.question.requiredTeacherMethod} instead.`,
      scoreNormalized: 0.25,
      recommendedNextAction: "RETRY_WITH_METHOD_WORKING",
    };
  }

  // 4. Check known misconceptions
  for (const m of input.question.commonMisconceptions) {
    if (m.pattern.test(raw)) {
      return {
        questionId: input.question.id,
        verdict: "PARTIALLY_CORRECT",
        methodCompliant: false,
        performanceMode,
        hintsUsed: input.hintsUsed,
        misconceptionCategory: m.category,
        confidence: 0.92,
        feedbackText: m.feedback,
        scoreNormalized: 0.45,
        recommendedNextAction: "RETRY_WITH_METHOD_WORKING",
      };
    }
  }

  // 5. Correct final answer — check whether required working tokens are present
  if (answerMatches) {
    const hasWorking =
      input.question.requiredWorkingTokens.length === 0 ||
      input.question.requiredWorkingTokens.some((tok) =>
        lower.includes(tok.toLowerCase())
      );

    if (!hasWorking) {
      return {
        questionId: input.question.id,
        verdict: "CORRECT_WITH_WRONG_WORKING",
        methodCompliant: false,
        performanceMode,
        hintsUsed: input.hintsUsed,
        misconceptionCategory: "missing-required-working",
        confidence: 0.9,
        feedbackText: `Your final answer (${input.question.expectedFinalAnswer}) is correct! To earn full marks under ${input.question.requiredTeacherMethod}, please also show your intermediate working step.`,
        scoreNormalized: 0.6,
        recommendedNextAction: "RETRY_WITH_METHOD_WORKING",
      };
    }

    // Assisted correct answers are explicitly capped below independent mastery
    const score = performanceMode === "INDEPENDENT" ? 1.0 : 0.72;
    return {
      questionId: input.question.id,
      verdict: "CORRECT",
      methodCompliant: true,
      performanceMode,
      hintsUsed: input.hintsUsed,
      misconceptionCategory: null,
      confidence: 0.97,
      feedbackText:
        performanceMode === "INDEPENDENT"
          ? `Well done! Both your answer (${input.question.expectedFinalAnswer}) and your working follow ${input.question.requiredTeacherMethod} independently.`
          : `Nice work completing this step with ${input.question.requiredTeacherMethod}! Because you used a hint on this one, we will try a fresh question independently to confirm it has stuck.`,
      scoreNormalized: score,
      recommendedNextAction: "ADVANCE_INDEPENDENT_PRACTICE",
    };
  }

  // 6. Incorrect answer
  return {
    questionId: input.question.id,
    verdict: "INCORRECT",
    methodCompliant: false,
    performanceMode,
    hintsUsed: input.hintsUsed,
    misconceptionCategory: "procedural-or-arithmetic-error",
    confidence: 0.88,
    feedbackText: `Not quite yet—let's check your steps under ${input.question.requiredTeacherMethod}. You can try again, press Hint, or ask for a worked example.`,
    scoreNormalized: 0.15,
    recommendedNextAction: "SHOW_WORKED_EXAMPLE",
  };
}
