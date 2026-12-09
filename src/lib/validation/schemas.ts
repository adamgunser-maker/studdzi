import { z } from "zod";

export const RoleSchema = z.enum(["STUDENT", "GUARDIAN", "ADMIN"]);

export const EducationalStageSchema = z.enum([
  "PRIMARY",
  "SECONDARY",
  "UNIVERSITY",
]);

export const AgeBandSchema = z.enum([
  "AGE_6_8",
  "AGE_9_11",
  "AGE_12_14",
  "AGE_15_17",
  "AGE_18_PLUS",
]);

export const SyntheticSignInSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
});

export const OnboardingSchema = z.object({
  studentProfileId: z.string().min(1),
  educationalStage: EducationalStageSchema,
  ageBand: AgeBandSchema,
  country: z.string().trim().min(2).max(80),
  curriculumFramework: z.string().trim().min(2).max(120),
  subjects: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(100),
        code: z.string().trim().min(2).max(32),
        targetLevel: z.string().trim().min(2).max(60),
      })
    )
    .min(1)
    .max(12),
  learningGoals: z.array(z.string().trim().min(3).max(200)).min(1).max(8),
  upcomingAssessments: z
    .array(
      z.object({
        subjectName: z.string().trim().min(2).max(100),
        title: z.string().trim().min(3).max(120),
        assessmentType: z.string().trim().min(2).max(60),
        dueDate: z.string().min(8).max(40),
      })
    )
    .max(10)
    .default([]),
  preferredInteractionMethods: z
    .array(z.string().trim().min(2).max(120))
    .min(1)
    .max(6),
  optionalSupportPreferences: z
    .array(z.string().trim().min(2).max(160))
    .max(6)
    .default([]),
});

export const StudyTurnSchema = z.object({
  studentProfileId: z.string().min(1),
  subjectId: z.string().min(1),
  objectiveId: z.string().min(1).optional(),
  message: z.string().trim().min(1).max(2000),
});

export const ResourceUploadPlaceholderSchema = z.object({
  studentProfileId: z.string().min(1),
  subjectId: z.string().min(1),
  title: z.string().trim().min(3).max(160),
  resourceType: z.enum([
    "WORKSHEET",
    "SYLLABUS",
    "TEACHER_NOTES",
    "PAST_PAPER",
    "STUDY_GUIDE",
  ]),
  mimeType: z.enum([
    "application/pdf",
    "text/plain",
    "text/markdown",
    "image/png",
    "image/jpeg",
  ]),
  sampleContent: z.string().trim().min(1).max(10000),
});

export const ResearchConsentUpdateSchema = z.object({
  studentProfileId: z.string().min(1),
  researchOptIn: z.boolean(),
  policyVersion: z.string().min(3).max(40).default("2026.1-synthetic"),
});

export const GovernanceRequestSchema = z.object({
  studentProfileId: z.string().min(1),
  requestType: z.enum(["EXPORT", "DELETION", "RETENTION_REVIEW"]),
  notes: z.string().trim().max(500).optional(),
});

export const ConsentWithdrawalSchema = z.object({
  consentRecordId: z.string().min(1),
});
