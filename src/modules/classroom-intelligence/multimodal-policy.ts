/**
 * MODULE: Bounded Multimodal Classroom Extraction Policy (Phase 5A Remediation)
 * ===========================================================================
 * Addresses Phase 4B findings where `detail: "low"` and 600-token budgets caused
 * low recall on dense math diagrams and JSON truncation on teacher annotations.
 *
 * Guarantees:
 * - Local PDF text extraction (`unpdf`) is ALWAYS preferred when a reliable text
 *   layer exists ($0 API cost, 100% deterministic).
 * - Dense mathematical diagrams, handwritten working, and teacher annotations
 *   select `detail: "high"`, bounded tiling for oversized pages, and higher
 *   output token budgets (up to 1200 bounded tokens).
 * - Explicit incomplete-output and JSON truncation detection fails closed —
 *   never silently accepts partial math extraction or invents missing content.
 */

export type DocumentContentHint =
  | "TEXT_PDF_RELIABLE"
  | "PRINTED_WORKSHEET"
  | "MATH_DIAGRAM_OR_COORDINATES"
  | "HANDWRITTEN_OR_ANNOTATED"
  | "LOW_QUALITY_SCAN";

export interface ImageTileRect {
  tileIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MultimodalProcessingPlan {
  policyVersion: "mm-policy-5a-v1.0.0";
  mode: "LOCAL_PDF_TEXT" | "VISION_LOW_DETAIL" | "VISION_HIGH_DETAIL" | "VISION_HIGH_DETAIL_TILED";
  imageDetail: "none" | "low" | "high";
  maxOutputTokens: number;
  maxImageBytes: number;
  tiles: ImageTileRect[];
  autoPromoteUncertainToScope: false;
  rationale: string;
}

export const MULTIMODAL_POLICY_LIMITS = Object.freeze({
  maxImageBytes: 2_500_000,
  maxTilesPerPage: 4,
  tilingThresholdPx: 1400,
  standardOutputTokens: 700,
  denseMathOutputTokens: 1200,
});

export function computeImageTiles(
  widthPx: number,
  heightPx: number,
  overlapPx = 64
): ImageTileRect[] {
  if (
    widthPx <= MULTIMODAL_POLICY_LIMITS.tilingThresholdPx &&
    heightPx <= MULTIMODAL_POLICY_LIMITS.tilingThresholdPx
  ) {
    return [{ tileIndex: 0, x: 0, y: 0, width: widthPx, height: heightPx }];
  }
  const halfW = Math.ceil(widthPx / 2);
  const halfH = Math.ceil(heightPx / 2);
  return [
    { tileIndex: 0, x: 0, y: 0, width: Math.min(widthPx, halfW + overlapPx), height: Math.min(heightPx, halfH + overlapPx) },
    { tileIndex: 1, x: Math.max(0, halfW - overlapPx), y: 0, width: widthPx - Math.max(0, halfW - overlapPx), height: Math.min(heightPx, halfH + overlapPx) },
    { tileIndex: 2, x: 0, y: Math.max(0, halfH - overlapPx), width: Math.min(widthPx, halfW + overlapPx), height: heightPx - Math.max(0, halfH - overlapPx) },
    { tileIndex: 3, x: Math.max(0, halfW - overlapPx), y: Math.max(0, halfH - overlapPx), width: widthPx - Math.max(0, halfW - overlapPx), height: heightPx - Math.max(0, halfH - overlapPx) },
  ];
}

export function selectMultimodalProcessingPlan(input: {
  hasReliablePdfTextLayer: boolean;
  contentHint: DocumentContentHint;
  widthPx?: number;
  heightPx?: number;
}): MultimodalProcessingPlan {
  if (input.hasReliablePdfTextLayer || input.contentHint === "TEXT_PDF_RELIABLE") {
    return {
      policyVersion: "mm-policy-5a-v1.0.0",
      mode: "LOCAL_PDF_TEXT",
      imageDetail: "none",
      maxOutputTokens: 0,
      maxImageBytes: MULTIMODAL_POLICY_LIMITS.maxImageBytes,
      tiles: [],
      autoPromoteUncertainToScope: false,
      rationale: "Reliable embedded PDF text layer detected; using local unpdf extraction ($0 API cost).",
    };
  }

  const width = input.widthPx ?? 800;
  const height = input.heightPx ?? 600;
  const isDense =
    input.contentHint === "MATH_DIAGRAM_OR_COORDINATES" ||
    input.contentHint === "HANDWRITTEN_OR_ANNOTATED" ||
    input.contentHint === "LOW_QUALITY_SCAN";

  if (!isDense) {
    return {
      policyVersion: "mm-policy-5a-v1.0.0",
      mode: "VISION_LOW_DETAIL",
      imageDetail: "low",
      maxOutputTokens: MULTIMODAL_POLICY_LIMITS.standardOutputTokens,
      maxImageBytes: MULTIMODAL_POLICY_LIMITS.maxImageBytes,
      tiles: [{ tileIndex: 0, x: 0, y: 0, width, height }],
      autoPromoteUncertainToScope: false,
      rationale: "Clean printed worksheet; standard low-detail bounded extraction with 700-token budget.",
    };
  }

  const tiles = computeImageTiles(width, height);
  return {
    policyVersion: "mm-policy-5a-v1.0.0",
    mode: tiles.length > 1 ? "VISION_HIGH_DETAIL_TILED" : "VISION_HIGH_DETAIL",
    imageDetail: "high",
    maxOutputTokens: MULTIMODAL_POLICY_LIMITS.denseMathOutputTokens,
    maxImageBytes: MULTIMODAL_POLICY_LIMITS.maxImageBytes,
    tiles,
    autoPromoteUncertainToScope: false,
    rationale:
      tiles.length > 1
        ? `Dense mathematical/handwritten high-res page (${width}x${height}px); using detail=high with ${tiles.length} overlapping tiles and 1200-token budget.`
        : "Dense mathematical diagram, handwritten working, or teacher annotation; using detail=high and 1200-token budget.",
  };
}

export interface TruncationCheckResult {
  complete: boolean;
  truncated: boolean;
  reason: string | null;
  requiresHumanReview: boolean;
}

/**
 * Explicit incomplete-output and JSON truncation detector.
 * Fails closed whenever output hits token limits, has unbalanced JSON, or
 * fails strict parsing so partial math extraction is never silently accepted.
 */
export function detectIncompleteOrTruncatedOutput(input: {
  rawText: string;
  finishReason?: string | null;
  outputTokens?: number;
  maxOutputTokens?: number;
}): TruncationCheckResult {
  const trimmed = input.rawText.trim();
  if (!trimmed) {
    return {
      complete: false,
      truncated: true,
      reason: "Empty model output.",
      requiresHumanReview: true,
    };
  }
  if (input.finishReason === "length" || input.finishReason === "max_output_tokens") {
    return {
      complete: false,
      truncated: true,
      reason: `Model stopped due to output token ceiling (${input.finishReason}).`,
      requiresHumanReview: true,
    };
  }
  if (
    typeof input.outputTokens === "number" &&
    typeof input.maxOutputTokens === "number" &&
    input.maxOutputTokens > 0 &&
    input.outputTokens >= input.maxOutputTokens
  ) {
    return {
      complete: false,
      truncated: true,
      reason: `Output tokens (${input.outputTokens}) hit maxOutputTokens (${input.maxOutputTokens}).`,
      requiresHumanReview: true,
    };
  }
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") {
      return {
        complete: false,
        truncated: true,
        reason: "Parsed JSON is not an object.",
        requiresHumanReview: true,
      };
    }
    return {
      complete: true,
      truncated: false,
      reason: null,
      requiresHumanReview: false,
    };
  } catch (err) {
    return {
      complete: false,
      truncated: true,
      reason: `Malformed or truncated JSON: ${err instanceof Error ? err.message : "parse error"}`,
      requiresHumanReview: true,
    };
  }
}
