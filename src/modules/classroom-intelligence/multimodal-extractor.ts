import { assertLiveProviderActivationAllowed } from "@/lib/ai/provider-gate";

/**
 * MODULE: AI-Assisted Multimodal Document Intelligence Foundation (Section 3)
 * ============================================================================
 * Prepares structured vision extraction for future multimodal interpretation of:
 * - Photographs of school worksheets
 * - Scanned revision booklets
 * - Handwritten teacher instructions
 * - Mathematical notation, tables, charts, diagrams, and worked examples
 *
 * Rules:
 * - Distinguishes READABLE, UNCERTAIN, and UNREADABLE segments.
 * - Never invents missing text or presents uncertain interpretations as verified facts.
 * - Never auto-promotes AI-extracted instructions into approved CurriculumScopeVersion.
 * - Inactive in Phase 3A (no live external vision requests).
 */

export type ReadabilityClassification = "READABLE" | "UNCERTAIN" | "UNREADABLE";

export type VisualContentCategory =
  | "PRINTED_TEXT"
  | "HANDWRITTEN_INSTRUCTION"
  | "MATHEMATICAL_NOTATION"
  | "TABLE_OR_CHART"
  | "DIAGRAM"
  | "WORKED_EXAMPLE";

export interface MultimodalExtractedSegment {
  pageNumber: number;
  category: VisualContentCategory;
  readability: ReadabilityClassification;
  extractedText: string | null; // null when UNREADABLE — never invent missing text
  confidence: number;
  requiresHumanReview: boolean;
  reviewNote: string | null;
}

export interface MultimodalVisionExtractionResult {
  adapterId: string;
  isLiveVisionProvider: boolean;
  autoPromotedToScope: false; // Strictly prohibited
  segments: MultimodalExtractedSegment[];
}

export interface MultimodalVisionExtractor {
  readonly adapterId: string;
  readonly isLiveVisionProvider: boolean;
  interpretImagePage(input: {
    pageNumber: number;
    mimeType: "image/png" | "image/jpeg";
    imageBuffer: Buffer;
    filename: string;
  }): Promise<MultimodalVisionExtractionResult>;
}

/**
 * Prepared live vision adapter — blocked by the Phase 3A activation gate.
 */
export class PreparedOpenAiVisionAdapter implements MultimodalVisionExtractor {
  public readonly adapterId = "openai-vision-candidate-v1";
  public readonly isLiveVisionProvider = true;

  async interpretImagePage(): Promise<MultimodalVisionExtractionResult> {
    assertLiveProviderActivationAllowed(this.adapterId);
  }
}

/**
 * Deterministic Phase 3A multimodal fixture adapter.
 * Clearly labels every image output as requiring human review / synthetic fixture.
 */
export class DeterministicVisionFixtureAdapter
  implements MultimodalVisionExtractor
{
  public readonly adapterId = "deterministic-vision-fixture-v1";
  public readonly isLiveVisionProvider = false;

  async interpretImagePage(input: {
    pageNumber: number;
    mimeType: "image/png" | "image/jpeg";
    imageBuffer: Buffer;
    filename: string;
  }): Promise<MultimodalVisionExtractionResult> {
    return {
      adapterId: this.adapterId,
      isLiveVisionProvider: false,
      autoPromotedToScope: false,
      segments: [
        {
          pageNumber: input.pageNumber,
          category: "PRINTED_TEXT",
          readability: "UNCERTAIN",
          extractedText: null,
          confidence: 0.0,
          requiresHumanReview: true,
          reviewNote: `SYNTHETIC_OCR_FIXTURE: Genuine image OCR is inactive in Phase 3A for "${input.filename}". Please transcribe or verify manually.`,
        },
      ],
    };
  }
}

export const multimodalVisionFixtureAdapter =
  new DeterministicVisionFixtureAdapter();
