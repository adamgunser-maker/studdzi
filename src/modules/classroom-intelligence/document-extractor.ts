import { extractText } from "unpdf";
import type { ExtractionMethod } from "@prisma/client";
import {
  withProcessingTimeout,
  type DetectedFileFormat,
} from "./file-validation";

/**
 * Provider-independent Document Extraction Pipeline.
 *
 * Operational Status:
 * - GENUINE_PLAIN_TEXT: Real local UTF-8 text parsing.
 * - GENUINE_PDF_TEXT: Real local text extraction from text-based PDFs via `unpdf`.
 * - SYNTHETIC_OCR_FIXTURE: Local neural OCR is not bundled without external
 *   traineddata downloads; image pages and scanned (non-text) PDFs are
 *   explicitly flagged and handled via clearly labelled synthetic fixtures or
 *   manual student/guardian transcription—never presented as genuine OCR.
 */

export interface ExtractedFlag {
  kind:
    | "MATHEMATICAL_NOTATION"
    | "DIAGRAM_OR_TABLE"
    | "HANDWRITING_OR_IMAGE_OCR_LIMITATION"
    | "LOW_CONFIDENCE_CONTENT";
  message: string;
  excerpt?: string;
}

export interface ExtractedPageOutput {
  pageNumber: number;
  extractionMethod: ExtractionMethod;
  rawExtractedText: string;
  headings: string[];
  questionNumbers: string[];
  flaggedItems: ExtractedFlag[];
  confidenceScore: number;
  processingErrors: string[];
}

export interface DocumentExtractionResult {
  extractorId: string;
  pages: ExtractedPageOutput[];
  usesSyntheticOcrFixture: boolean;
}

export interface DocumentExtractor {
  readonly extractorId: string;
  extract(input: {
    buffer: Buffer;
    detectedFormat: DetectedFileFormat;
    filename: string;
    syntheticImageHintText?: string;
  }): Promise<DocumentExtractionResult>;
}

function analyzePageStructure(
  text: string,
  extractionMethod: ExtractionMethod
): {
  headings: string[];
  questionNumbers: string[];
  flaggedItems: ExtractedFlag[];
  confidenceScore: number;
} {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const headings: string[] = [];
  const questionNumbers: string[] = [];
  const flaggedItems: ExtractedFlag[] = [];

  for (const line of lines) {
    if (
      /^#{1,3}\s+/.test(line) ||
      /^(Section|Topic|Unit|Part|Page)\s+\d+/i.test(line) ||
      (/^[A-Z][A-Za-z0-9 &:,—-]{3,65}$/.test(line) &&
        !line.endsWith(".") &&
        !line.includes("="))
    ) {
      const cleaned = line.replace(/^#{1,3}\s+/, "");
      if (!headings.includes(cleaned)) headings.push(cleaned);
    }

    const qMatch = line.match(/^(?:Q(?:uestion)?\s*\d+[a-z]?|\d+\s*[.)])\b/i);
    if (qMatch && !questionNumbers.includes(qMatch[0])) {
      questionNumbers.push(qMatch[0]);
    }
  }

  // Flag mathematical notation that benefits from verification
  const mathMatch = text.match(/(\d+\s*\/\s*\d+|[÷×√^]|\\frac|>=|<=)/);
  if (mathMatch) {
    flaggedItems.push({
      kind: "MATHEMATICAL_NOTATION",
      message:
        "Contains mathematical symbols or fraction notation; verify extracted symbols match the original page.",
      excerpt: mathMatch[0],
    });
  }

  // Flag diagrams, compass grids, or tables
  const diagramMatch = text.match(
    /(\[Diagram[^\]]*\]|\[Table[^\]]*\]|compass\s+rose|coordinate\s+grid|number\s+line)/i
  );
  if (diagramMatch) {
    flaggedItems.push({
      kind: "DIAGRAM_OR_TABLE",
      message:
        "References a diagram, grid, or table that cannot be fully represented as plain text.",
      excerpt: diagramMatch[0],
    });
  }

  if (extractionMethod === "SYNTHETIC_OCR_FIXTURE") {
    flaggedItems.push({
      kind: "HANDWRITING_OR_IMAGE_OCR_LIMITATION",
      message:
        "Image/scanned page processed via Phase 2 synthetic OCR fixture (local neural OCR not installed). Please review or transcribe manually.",
    });
  }

  const baseConfidence =
    extractionMethod === "GENUINE_PLAIN_TEXT"
      ? 0.98
      : extractionMethod === "GENUINE_PDF_TEXT"
        ? text.trim().length > 20
          ? 0.92
          : 0.35
        : 0.45;

  return {
    headings: headings.slice(0, 12),
    questionNumbers: questionNumbers.slice(0, 25),
    flaggedItems,
    confidenceScore: baseConfidence,
  };
}

export class LocalPhase2DocumentExtractor implements DocumentExtractor {
  public readonly extractorId = "local-phase2-extractor-v1";

  async extract(input: {
    buffer: Buffer;
    detectedFormat: DetectedFileFormat;
    filename: string;
    syntheticImageHintText?: string;
  }): Promise<DocumentExtractionResult> {
    return withProcessingTimeout(async () => {
      if (input.detectedFormat === "PLAIN_TEXT") {
        const text = input.buffer.toString("utf8");
        const pageChunks = text.includes("\f")
          ? text.split("\f").filter((c) => c.trim().length > 0)
          : [text];

        const pages: ExtractedPageOutput[] = pageChunks.map((chunk, idx) => {
          const analysis = analyzePageStructure(chunk, "GENUINE_PLAIN_TEXT");
          return {
            pageNumber: idx + 1,
            extractionMethod: "GENUINE_PLAIN_TEXT",
            rawExtractedText: chunk.trim(),
            ...analysis,
            processingErrors: [],
          };
        });

        return {
          extractorId: this.extractorId,
          pages,
          usesSyntheticOcrFixture: false,
        };
      }

      if (input.detectedFormat === "PDF") {
        const pdfBytes = new Uint8Array(input.buffer);
        const extracted = await extractText(pdfBytes, { mergePages: false });
        const rawPages = Array.isArray(extracted.text)
          ? extracted.text
          : [String(extracted.text ?? "")];

        let usedFixture = false;
        const pages: ExtractedPageOutput[] = rawPages.map((pageText, idx) => {
          const trimmed = (pageText ?? "").trim();
          if (trimmed.length === 0) {
            usedFixture = true;
            const fallbackText =
              "[UNREADABLE_SCANNED_PAGE — No embedded text layer found in PDF; local OCR not enabled in Phase 2. Please transcribe or upload a text-based version.]";
            const analysis = analyzePageStructure(
              fallbackText,
              "SYNTHETIC_OCR_FIXTURE"
            );
            return {
              pageNumber: idx + 1,
              extractionMethod: "SYNTHETIC_OCR_FIXTURE",
              rawExtractedText: fallbackText,
              ...analysis,
              confidenceScore: 0.15,
              processingErrors: [
                "No embedded PDF text layer detected on this page.",
              ],
            };
          }

          const analysis = analyzePageStructure(trimmed, "GENUINE_PDF_TEXT");
          return {
            pageNumber: idx + 1,
            extractionMethod: "GENUINE_PDF_TEXT",
            rawExtractedText: trimmed,
            ...analysis,
            processingErrors: [],
          };
        });

        return {
          extractorId: this.extractorId,
          pages,
          usesSyntheticOcrFixture: usedFixture,
        };
      }

      // PNG / JPEG — honestly labelled synthetic OCR fixture (never presented as genuine OCR)
      const fixtureText = input.syntheticImageHintText?.trim()
        ? `[SYNTHETIC_OCR_FIXTURE for ${input.filename}]\n${input.syntheticImageHintText.trim()}`
        : `[SYNTHETIC_OCR_FIXTURE for ${input.filename}] Local image OCR is not enabled in Phase 2 without external OCR models. Use manual correction to enter the page text accurately.`;

      const analysis = analyzePageStructure(
        fixtureText,
        "SYNTHETIC_OCR_FIXTURE"
      );
      return {
        extractorId: this.extractorId,
        pages: [
          {
            pageNumber: 1,
            extractionMethod: "SYNTHETIC_OCR_FIXTURE",
            rawExtractedText: fixtureText,
            ...analysis,
            processingErrors: [
              "Local neural OCR is unavailable in Phase 2; labelled synthetic fixture applied.",
            ],
          },
        ],
        usesSyntheticOcrFixture: true,
      };
    });
  }
}

export const documentExtractor: DocumentExtractor =
  new LocalPhase2DocumentExtractor();
