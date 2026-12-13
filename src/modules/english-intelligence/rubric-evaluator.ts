import type { PilotAgeSubBand } from "@/modules/pilot/pilot-scope-config";

/**
 * MODULE: Rubric-Based English Assessment Engine (Phase 6A Founder Amendment)
 * ===========================================================================
 * Gives English first-class architectural equality alongside Mathematics across:
 *  - Reading comprehension
 *  - Spelling and vocabulary
 *  - Grammar and punctuation
 *  - Creative writing
 *  - Written expression
 *  - Text interpretation
 *  - Sentence and paragraph structure
 *
 * Key Guarantees:
 * - Rubric-based multi-criterion evaluation (NOT binary right/wrong).
 * - Supports multiple valid answers and contextual reasoning.
 * - Preserves teacher-specific methods and marking criteria.
 * - Produces constructive, age-adapted feedback (8–9, 10–11, 12–13).
 * - Uncertainty-aware: flags ambiguous/subjective responses for educator review
 *   rather than pretending high certainty.
 */

export type EnglishDomain =
  | "READING_COMPREHENSION"
  | "SPELLING_AND_VOCABULARY"
  | "GRAMMAR_AND_PUNCTUATION"
  | "CREATIVE_WRITING"
  | "WRITTEN_EXPRESSION"
  | "TEXT_INTERPRETATION"
  | "SENTENCE_AND_PARAGRAPH_STRUCTURE";

export interface TeacherRubricCriterion {
  criterionKey: string;
  label: string;
  maxPoints: number;
  teacherGuidance: string;
  acceptedEvidenceKeywords: string[];
  allowsMultipleValidAnswers: boolean;
}

export interface EnglishAssessmentInput {
  ageSubBand: PilotAgeSubBand;
  domain: EnglishDomain;
  taskPrompt: string;
  teacherMethodOrCriteria: string;
  rubric: TeacherRubricCriterion[];
  studentResponse: string;
}

export interface EnglishCriterionScore {
  criterionKey: string;
  label: string;
  awardedPoints: number;
  maxPoints: number;
  band: "EMERGING" | "DEVELOPING" | "PROFICIENT" | "UNCERTAIN_NEEDS_TEACHER_REVIEW";
  evidenceObserved: string[];
  constructiveNote: string;
}

export interface EnglishRubricEvaluationResult {
  domain: EnglishDomain;
  ageSubBand: PilotAgeSubBand;
  isBinaryGrading: false;
  supportsMultipleValidAnswers: true;
  teacherCriteriaPreserved: string;
  criterionScores: EnglishCriterionScore[];
  totalAwarded: number;
  totalMax: number;
  overallBand: "EMERGING" | "DEVELOPING" | "PROFICIENT" | "UNCERTAIN_NEEDS_TEACHER_REVIEW";
  uncertaintyFlagged: boolean;
  uncertaintyReason: string | null;
  constructiveFeedback: string;
  nextStepSuggestion: string;
}

export function evaluateEnglishRubricResponse(
  input: EnglishAssessmentInput
): EnglishRubricEvaluationResult {
  const response = input.studentResponse.trim();
  const lower = response.toLowerCase();
  const wordCount = response.length > 0 ? response.split(/\s+/).length : 0;
  const sentenceCount = response
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean).length;

  // Uncertainty check: very brief or highly creative/interpretive responses require human nuance
  let uncertaintyFlagged = false;
  let uncertaintyReason: string | null = null;

  if (wordCount < 5) {
    uncertaintyFlagged = true;
    uncertaintyReason =
      "Response is very brief; unable to reliably judge contextual reasoning without a short follow-up explanation.";
  }

  const criterionScores: EnglishCriterionScore[] = input.rubric.map((crit) => {
    const matched = crit.acceptedEvidenceKeywords.filter((kw) =>
      lower.includes(kw.toLowerCase())
    );
    const hasReasoningConnector = /\b(because|since|shows|suggests|for example|therefore|however|although|evidence)\b/i.test(
      response
    );
    const hasBasicPunctuation = /[.!?]$/.test(response) && /^[A-Z]/.test(response);

    let ratio = 0;
    if (crit.acceptedEvidenceKeywords.length > 0) {
      ratio = matched.length / crit.acceptedEvidenceKeywords.length;
    }
    if (crit.allowsMultipleValidAnswers && wordCount >= 12 && hasReasoningConnector) {
      ratio = Math.max(ratio, 0.72);
    }
    if (crit.criterionKey === "punctuation_and_sentences" && hasBasicPunctuation && sentenceCount >= 2) {
      ratio = Math.max(ratio, 0.85);
    }

    // For open-ended creative/interpretive tasks with original phrasing not matching keywords,
    // flag uncertainty instead of unfairly marking 0!
    if (
      crit.allowsMultipleValidAnswers &&
      matched.length === 0 &&
      wordCount >= 15 &&
      (input.domain === "CREATIVE_WRITING" || input.domain === "TEXT_INTERPRETATION")
    ) {
      uncertaintyFlagged = true;
      uncertaintyReason =
        "Original interpretive/creative response uses phrasing outside preset rubric keywords; staged for teacher review rather than penalised.";
      return {
        criterionKey: crit.criterionKey,
        label: crit.label,
        awardedPoints: Math.round(crit.maxPoints * 0.65),
        maxPoints: crit.maxPoints,
        band: "UNCERTAIN_NEEDS_TEACHER_REVIEW",
        evidenceObserved: ["Original student phrasing detected (multiple valid answers supported)"],
        constructiveNote: `Your original idea is worth discussing with your teacher alongside "${crit.teacherGuidance}".`,
      };
    }

    const awarded = Math.min(crit.maxPoints, Math.round(ratio * crit.maxPoints));
    const pct = crit.maxPoints > 0 ? awarded / crit.maxPoints : 0;
    const band: EnglishCriterionScore["band"] =
      pct >= 0.75 ? "PROFICIENT" : pct >= 0.45 ? "DEVELOPING" : "EMERGING";

    return {
      criterionKey: crit.criterionKey,
      label: crit.label,
      awardedPoints: awarded,
      maxPoints: crit.maxPoints,
      band,
      evidenceObserved:
        matched.length > 0
          ? matched
          : hasReasoningConnector
            ? ["Contextual reasoning connector observed"]
            : [],
      constructiveNote:
        band === "PROFICIENT"
          ? `Strong work meeting "${crit.label}" (${crit.teacherGuidance}).`
          : `Next step for "${crit.label}": build on your idea using ${crit.teacherGuidance}.`,
    };
  });

  const totalAwarded = criterionScores.reduce((s, c) => s + c.awardedPoints, 0);
  const totalMax = criterionScores.reduce((s, c) => s + c.maxPoints, 0);
  const overallPct = totalMax > 0 ? totalAwarded / totalMax : 0;
  const overallBand: EnglishRubricEvaluationResult["overallBand"] = uncertaintyFlagged
    ? "UNCERTAIN_NEEDS_TEACHER_REVIEW"
    : overallPct >= 0.75
      ? "PROFICIENT"
      : overallPct >= 0.45
        ? "DEVELOPING"
        : "EMERGING";

  const feedbackIntro =
    input.ageSubBand === "8-9"
      ? "Great effort sharing your ideas in writing!"
      : input.ageSubBand === "10-11"
        ? "Good progress applying your class criteria."
        : "Thoughtful written response with clear room to sharpen your evidence.";

  return {
    domain: input.domain,
    ageSubBand: input.ageSubBand,
    isBinaryGrading: false,
    supportsMultipleValidAnswers: true,
    teacherCriteriaPreserved: input.teacherMethodOrCriteria,
    criterionScores,
    totalAwarded,
    totalMax,
    overallBand,
    uncertaintyFlagged,
    uncertaintyReason,
    constructiveFeedback: `${feedbackIntro} ${criterionScores.map((c) => c.constructiveNote).join(" ")}`,
    nextStepSuggestion: uncertaintyFlagged
      ? "Check this draft together with your teacher or explain one extra example from the text."
      : `Try revising one sentence to make "${input.teacherMethodOrCriteria}" even clearer.`,
  };
}
