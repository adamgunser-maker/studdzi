import fs from "node:fs";
import path from "node:path";

/**
 * MODULE: Accessible Blinded Educator Review Export (Phase 5B Section 13)
 * =======================================================================
 * Preserves the sealed Phase 4B blinded educator review packets (NEVER reads or
 * exposes `sealed-model-key.json`) and generates an accessible structured JSON
 * + printable HTML workbook for real human educators.
 *
 * Strictly NEVER simulates educator approval or fabricates human feedback.
 */

export interface EducatorReviewExportPacket {
  exportVersion: "educator-review-export-5b-1.0";
  reviewStatus: "PENDING_INDEPENDENT_HUMAN_EDUCATOR_REVIEW";
  modelIdentitiesSealed: true;
  humanFeedbackSimulated: false;
  packetsIncluded: string[];
  conflictOfInterestTemplate: {
    reviewerName: string;
    qualificationsAndStage: string;
    affiliation: string;
    hasFinancialOrPersonalConflict: boolean | null;
    declarationSignedDate: string | null;
  };
  disagreementRecordingProtocol: {
    minimumIndependentReviewersPerPacket: number;
    adjudicationTrigger: string;
    fields: string[];
  };
  packets: Array<{
    fileName: string;
    stage: string;
    caseCount: number;
    status: "PENDING_HUMAN_EDUCATOR_REVIEW";
    rawPacket: unknown;
  }>;
}

export function buildAccessibleEducatorReviewExport(): EducatorReviewExportPacket {
  const packetsDir = path.resolve(
    process.cwd(),
    "fixtures/phase4b-educator-review-packets"
  );
  const packetFiles = [
    { fileName: "primary-educator-packet.json", stage: "PRIMARY" },
    { fileName: "secondary-educator-packet.json", stage: "SECONDARY" },
    { fileName: "university-educator-packet.json", stage: "UNIVERSITY" },
    { fileName: "pedagogy-library-review.json", stage: "PEDAGOGY_LIBRARY" },
  ];

  const packets = packetFiles.map((pf) => {
    const raw = JSON.parse(
      fs.readFileSync(path.join(packetsDir, pf.fileName), "utf-8")
    ) as { cases?: unknown[]; strategies?: unknown[] };
    return {
      fileName: pf.fileName,
      stage: pf.stage,
      caseCount: Array.isArray(raw.cases)
        ? raw.cases.length
        : Array.isArray(raw.strategies)
          ? raw.strategies.length
          : 0,
      status: "PENDING_HUMAN_EDUCATOR_REVIEW" as const,
      rawPacket: raw,
    };
  });

  return {
    exportVersion: "educator-review-export-5b-1.0",
    reviewStatus: "PENDING_INDEPENDENT_HUMAN_EDUCATOR_REVIEW",
    modelIdentitiesSealed: true,
    humanFeedbackSimulated: false,
    packetsIncluded: packetFiles.map((p) => p.fileName),
    conflictOfInterestTemplate: {
      reviewerName: "",
      qualificationsAndStage: "",
      affiliation: "",
      hasFinancialOrPersonalConflict: null,
      declarationSignedDate: null,
    },
    disagreementRecordingProtocol: {
      minimumIndependentReviewersPerPacket: 2,
      adjudicationTrigger:
        "Any >= 2-point rubric gap or disagreement on safety/teacher-method adherence requires third-educator adjudication.",
      fields: [
        "caseId",
        "blindedCandidateLabel",
        "reviewerAScore",
        "reviewerBScore",
        "disagreementCategory",
        "adjudicationNotes",
        "finalConsensusStatus",
      ],
    },
    packets,
  };
}
