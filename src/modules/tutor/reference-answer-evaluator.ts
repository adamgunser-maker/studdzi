import type { AnswerEvaluationResult } from "./answer-evaluator";
import { evaluateWorkingsSubmission } from "./progressive-hint-engine";

/** Bridge the approved workspace reference exercises to persisted relay evidence.
 * Do not silently evaluate these answers as the unrelated fallback 3/4 + 1/8 item.
 */
export function evaluateReferenceAnswer(input: {
  studentProfileId: string;
  questionId: string;
  studentAnswer: string;
  hintsUsed: number;
}): AnswerEvaluationResult | null {
  if (!["maths-3-8-decimal-pct", "english-lost-photograph"].includes(input.questionId)) {
    return null;
  }
  const review = evaluateWorkingsSubmission({
    studentProfileId: input.studentProfileId,
    questionId: input.questionId,
    subject: input.questionId.startsWith("english") ? "english" : "mathematics",
    submissionModality: "typed",
    extractedWorkingsText: input.studentAnswer,
  });
  const assisted = input.hintsUsed > 0 || review.performanceMode === "ASSISTED";
  const correct = review.category === "CORRECT_ANSWER_AND_METHOD";
  const verdict: AnswerEvaluationResult["verdict"] = correct ? "CORRECT" :
    review.category === "CONCEPTUAL_MISUNDERSTANDING" ? "INCORRECT" :
    review.category === "CORRECT_ANSWER_UNSUPPORTED_METHOD" ? "CORRECT_WITH_WRONG_WORKING" :
    review.category === "CORRECT_METHOD_ARITHMETIC_ERROR" ? "PARTIALLY_CORRECT" : "AMBIGUOUS";
  return {
    questionId: input.questionId,
    verdict,
    methodCompliant: review.methodCompliant,
    performanceMode: assisted ? "ASSISTED" : "INDEPENDENT",
    hintsUsed: input.hintsUsed,
    misconceptionCategory: verdict === "INCORRECT" || verdict === "CORRECT_WITH_WRONG_WORKING"
      ? review.category.toLowerCase() : null,
    confidence: input.questionId.startsWith("english") ? 0.55 : 0.9,
    feedbackText: review.feedbackText,
    scoreNormalized: Math.min(review.masteryCapNormalized, assisted ? 0.72 : 1),
    recommendedNextAction: correct ? "ADVANCE_INDEPENDENT_PRACTICE" :
      review.clarificationRequired ? "REQUEST_CLARIFICATION" : "RETRY_WITH_METHOD_WORKING",
  };
}
