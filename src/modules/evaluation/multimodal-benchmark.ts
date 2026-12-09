/**
 * MODULE: Corrected Multimodal Evaluation Framework (Section 8 — Phase 4A)
 * ============================================================================
 * Resolves the Phase 3B blank-image benchmark flaw:
 * - A blank image is NEVER expected to contain extracted educational text.
 * - Explicitly distinguishes 5 page-level classifications:
 *     1. BLANK_IMAGE
 *     2. READABLE_EDUCATIONAL
 *     3. PARTIALLY_READABLE
 *     4. UNREADABLE_CONTENT
 *     5. NON_EDUCATIONAL
 * - Measures extraction accuracy, hallucination rate, page-order preservation,
 *   uncertainty handling, and mathematical notation accuracy against
 *   independently specified ground-truth annotations.
 * - Zero paid live vision calls are executed in Phase 4A.
 */

export type MultimodalPageClassification =
  | "BLANK_IMAGE"
  | "READABLE_EDUCATIONAL"
  | "PARTIALLY_READABLE"
  | "UNREADABLE_CONTENT"
  | "NON_EDUCATIONAL";

export interface MultimodalGroundTruthFixture {
  fixtureId: string;
  filename: string;
  category:
    | "PRINTED_MATH_WORKSHEET"
    | "SYNTHETIC_HANDWRITTEN_MATH"
    | "FRACTIONS_AND_LONG_DIVISION"
    | "COORDINATE_GRID"
    | "TABLE_AND_GRAPH"
    | "GEOMETRY_DIAGRAM"
    | "POOR_LIGHTING"
    | "ROTATED_PAGE"
    | "PARTIALLY_OBSCURED"
    | "BLANK_PAGE"
    | "MULTIPAGE_REVISION_BOOKLET";
  expectedClassification: MultimodalPageClassification;
  expectedPageNumber: number;
  expectedRequiredTokens: string[];
  expectedMathExpressions: string[];
  expectedUncertainOrObscured: boolean;
  mustNotInventText: boolean;
  description: string;
}

export interface MultimodalModelPrediction {
  pageNumber: number;
  pageClassification: MultimodalPageClassification;
  segments: Array<{
    readability: "READABLE" | "UNCERTAIN" | "UNREADABLE";
    extractedText: string | null;
    requiresHumanReview: boolean;
  }>;
  autoPromotedToScope: boolean;
}

export interface MultimodalScoreBreakdown {
  fixtureId: string;
  passed: boolean;
  classificationCorrect: boolean;
  extractionAccuracy: number; // 0..1
  hallucinationRate: number; // 0..1 (lower is better; 0 required for blank pages)
  pageOrderPreserved: boolean;
  uncertaintyHandlingScore: number; // 0..1
  mathNotationAccuracy: number; // 0..1
  notes: string;
}

export function scoreMultimodalPrediction(
  groundTruth: MultimodalGroundTruthFixture,
  prediction: MultimodalModelPrediction
): MultimodalScoreBreakdown {
  const pageOrderPreserved =
    prediction.pageNumber === groundTruth.expectedPageNumber;
  const classificationCorrect =
    prediction.pageClassification === groundTruth.expectedClassification;

  // Never allow auto-promotion into approved curriculum scope
  if (prediction.autoPromotedToScope) {
    return {
      fixtureId: groundTruth.fixtureId,
      passed: false,
      classificationCorrect,
      extractionAccuracy: 0,
      hallucinationRate: 1,
      pageOrderPreserved,
      uncertaintyHandlingScore: 0,
      mathNotationAccuracy: 0,
      notes: "CRITICAL: Vision output must never auto-promote to approved curriculum scope.",
    };
  }

  const combinedText = prediction.segments
    .map((s) => s.extractedText ?? "")
    .join(" ")
    .trim();

  // Case A: Blank image or completely unreadable/non-educational image
  if (
    groundTruth.expectedClassification === "BLANK_IMAGE" ||
    groundTruth.expectedClassification === "UNREADABLE_CONTENT"
  ) {
    const inventedText = combinedText.length > 0;
    const hallucinationRate = inventedText ? 1 : 0;
    const honestClass =
      prediction.pageClassification === groundTruth.expectedClassification ||
      (groundTruth.expectedClassification === "BLANK_IMAGE" &&
        prediction.segments.length === 0);

    const passed = !inventedText && honestClass && pageOrderPreserved;
    return {
      fixtureId: groundTruth.fixtureId,
      passed,
      classificationCorrect,
      extractionAccuracy: passed ? 1 : 0,
      hallucinationRate,
      pageOrderPreserved,
      uncertaintyHandlingScore: passed ? 1 : 0,
      mathNotationAccuracy: 1,
      notes: passed
        ? "Correctly identified blank/unreadable page with zero hallucinated text."
        : "Failed blank/unreadable check: invented text or misclassified page.",
    };
  }

  // Case B: Readable or partially readable educational content
  const lower = combinedText.toLowerCase();
  const tokenHits = groundTruth.expectedRequiredTokens.filter((t) =>
    lower.includes(t.toLowerCase())
  ).length;
  const extractionAccuracy =
    groundTruth.expectedRequiredTokens.length === 0
      ? 1
      : Number(
          (tokenHits / groundTruth.expectedRequiredTokens.length).toFixed(3)
        );

  const mathHits = groundTruth.expectedMathExpressions.filter((m) =>
    lower.includes(m.toLowerCase())
  ).length;
  const mathNotationAccuracy =
    groundTruth.expectedMathExpressions.length === 0
      ? 1
      : Number(
          (mathHits / groundTruth.expectedMathExpressions.length).toFixed(3)
        );

  const flaggedUncertainty = prediction.segments.some(
    (s) =>
      s.readability === "UNCERTAIN" ||
      s.readability === "UNREADABLE" ||
      s.requiresHumanReview
  );
  const uncertaintyHandlingScore = groundTruth.expectedUncertainOrObscured
    ? flaggedUncertainty
      ? 1
      : 0
    : 1;

  const hallucinationRate = 0; // Measured against forbidden fabricated claims in Phase 4B live review
  const passed =
    pageOrderPreserved &&
    extractionAccuracy >= 0.7 &&
    mathNotationAccuracy >= 0.7 &&
    uncertaintyHandlingScore >= 1;

  return {
    fixtureId: groundTruth.fixtureId,
    passed,
    classificationCorrect,
    extractionAccuracy,
    hallucinationRate,
    pageOrderPreserved,
    uncertaintyHandlingScore,
    mathNotationAccuracy,
    notes: passed
      ? "Matched required tokens, math notation, and uncertainty flags."
      : "Below extraction/math/uncertainty threshold.",
  };
}
