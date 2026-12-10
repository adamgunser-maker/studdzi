import { z } from "zod";

/**
 * MODULE: Vault 2 Research Signal Schema (Phase 5A)
 * =================================================
 * Versioned, strictly minimised schema for collective educational research.
 *
 * Privacy Engineering Rules:
 * - Strictly rejects direct identifiers, free-text personal disclosures,
 *   raw student conversations, uploaded worksheets, teacher names, school names,
 *   exact dates of birth, exact locations, diagnostic/medical labels, and
 *   unapproved persistent cross-research student identifiers.
 * - Explicitly notes that pseudonymised records are NOT anonymous and carry
 *   residual re-identification risk requiring formal privacy review before any
 *   real-world Vault 2 ingestion.
 */

export const RESEARCH_SIGNAL_SCHEMA_VERSION = "research-signal-v1.0.0" as const;

export const FORBIDDEN_PII_KEYS = new Set([
  "name",
  "studentName",
  "displayName",
  "email",
  "dateOfBirth",
  "dob",
  "schoolName",
  "school",
  "address",
  "location",
  "phone",
  "rawConversation",
  "messages",
  "worksheetText",
  "uploadedFile",
  "teacherName",
  "teacherId",
  "diagnosis",
  "medicalCondition",
  "neurodivergence",
  "freeTextDisclosure",
  "accountId",
  "studentProfileId",
  "persistentStudentId",
]);

const EMAIL_OR_PHONE_REGEX =
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/i;

export const ResearchSignalSchema = z
  .object({
    schemaVersion: z.literal(RESEARCH_SIGNAL_SCHEMA_VERSION),
    protocolVersion: z.string().min(3).max(64),
    isSynthetic: z.literal(true), // Phase 5A hard block on non-synthetic records
    cohortRunId: z.string().min(3).max(64),
    // Optional within-study synthetic cluster tag only (NOT a persistent cross-research ID)
    syntheticLearnerClusterKey: z.string().min(3).max(40).optional(),
    educationalStage: z.enum(["PRIMARY", "SECONDARY", "UNIVERSITY"]),
    subjectCode: z.string().min(2).max(40),
    standardisedObjectiveCode: z.string().min(2).max(64),
    misconceptionCategory: z.string().min(2).max(64),
    teachingStrategyKey: z.string().min(2).max(64),
    teachingStrategyVersion: z.string().min(2).max(32),
    priorMasteryState: z.enum([
      "NOT_ASSESSED",
      "INTRODUCED",
      "DEVELOPING",
      "DEMONSTRATED_WITH_ASSISTANCE",
      "DEMONSTRATED_INDEPENDENTLY",
      "REVIEW_RECOMMENDED",
      "RETAINED_OVER_TIME",
    ]),
    baselineMasteryBand: z.enum(["LOW", "MEDIUM", "HIGH"]),
    questionDifficultyBand: z.enum(["FOUNDATIONAL", "STANDARD", "CHALLENGE"]),
    assistanceLevel: z.enum(["NONE", "SINGLE_HINT", "MULTI_HINT", "WORKED_SOLUTION"]),
    hintProgressionCount: z.number().int().min(0).max(10),
    independentOutcome: z.enum(["MASTERED", "PARTIAL", "NOT_MASTERED", "NOT_TESTED"]),
    assistedOutcome: z.enum(["CORRECT_WITH_HELP", "INCORRECT", "NOT_APPLICABLE"]),
    delayedRetrievalOutcome: z.enum([
      "RETAINED",
      "PARTIALLY_RETAINED",
      "FORGOTTEN",
      "MISSING",
    ]),
    attemptsRequired: z.number().int().min(1).max(20),
    elapsedTimeCategory: z.enum(["UNDER_5M", "5M_TO_15M", "15M_TO_30M", "OVER_30M"]),
    assessmentProximityCategory: z.enum([
      "NO_UPCOMING",
      "OVER_14_DAYS",
      "7_TO_14_DAYS",
      "UNDER_7_DAYS",
    ]),
    strategyChangedDuringRelay: z.boolean(),
    relayCompleted: z.boolean(),
    structuredExplanationClarity: z
      .enum(["CLEAR", "PARTIALLY_CLEAR", "UNCLEAR", "NOT_REPORTED"])
      .default("NOT_REPORTED"),
    selfReportedConfidenceBand: z
      .enum(["LOW", "MODERATE", "HIGH", "NOT_REPORTED"])
      .default("NOT_REPORTED"),
    curriculumMethodCompatible: z.boolean(),
    dataQualityFlag: z.enum(["COMPLETE", "PARTIAL_MISSING_RETENTION", "LOW_CONFIDENCE"]),
  })
  .strict(); // Rejects any unknown/unapproved field automatically

export type ResearchSignalEvent = z.infer<typeof ResearchSignalSchema>;

export const RESEARCH_SIGNAL_PRIVACY_DISCLOSURE = Object.freeze({
  schemaVersion: RESEARCH_SIGNAL_SCHEMA_VERSION,
  pseudonymisedIsNotAnonymous: true,
  residualReidentificationRisks: [
    "Rare combinations of educationalStage + subjectCode + misconceptionCategory + assessmentProximityCategory could narrow small school cohorts.",
    "Repeated signals from the same learner within a short window can create behavioural fingerprints.",
    "External auxiliary data (school timetables, assessment dates) can increase linkage risk.",
  ],
  mandatoryPreProductionGate:
    "Formal independent privacy impact assessment (NZ Privacy Act 2020 / COPPA / UK AADC / GDPR-K) required before any real-student Vault 2 ingestion.",
});

export function validateResearchSignalEvent(
  rawInput: Record<string, unknown>
):
  | { valid: true; signal: ResearchSignalEvent }
  | { valid: false; reason: string; rejectedKeys: string[] } {
  const rejectedKeys = Object.keys(rawInput).filter((k) =>
    FORBIDDEN_PII_KEYS.has(k)
  );
  if (rejectedKeys.length > 0) {
    return {
      valid: false,
      reason: `Rejected forbidden personal or identifying field(s): ${rejectedKeys.join(", ")}.`,
      rejectedKeys,
    };
  }

  for (const [k, v] of Object.entries(rawInput)) {
    if (typeof v === "string" && EMAIL_OR_PHONE_REGEX.test(v)) {
      return {
        valid: false,
        reason: `Rejected personal contact pattern detected in field "${k}".`,
        rejectedKeys: [k],
      };
    }
  }

  const parsed = ResearchSignalSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      valid: false,
      reason: parsed.error.issues
        .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
        .join("; "),
      rejectedKeys: [],
    };
  }

  return { valid: true, signal: parsed.data };
}
