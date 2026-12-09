import {
  AuditOutcome,
  VaultBoundary,
  type AgeBand,
  type EducationalStage,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import { withVault1RuntimeRole } from "@/lib/vaults/db-roles";
import {
  assertCanAccessStudent,
  logAuditEvent,
} from "@/lib/auth/authorization";
import { AuthorizationError, type AuthSession } from "@/lib/auth/types";

/**
 * MODULE: Student Intelligence (Vault 1)
 * ============================================================================
 * Responsibility:
 *   Individual learning profiles, mastery estimates, misconception tracking,
 *   interaction preferences, optional support preferences, and learning
 *   history.
 *
 * Ethical & Pedagogical Guardrails:
 *   - NEVER diagnoses students (no medical, neurodevelopmental, or clinical labels).
 *   - NEVER assigns fixed learning-style categories (e.g., "visual learner").
 *   - Strictly scoped to Vault 1 with server-side cross-account isolation.
 *
 * Phase 1 Status:
 *   - IMPLEMENTED: Server-authorised profile retrieval, synthetic onboarding
 *     persistence, mastery & learning-outcome summary views.
 *   - NOT_YET_IMPLEMENTED: Longitudinal forgetting-curve decay modelling,
 *     multi-term transfer graphs, automated misconception clustering.
 */

export const STUDENT_INTELLIGENCE_STATUS = Object.freeze({
  module: "student-intelligence",
  vault: "VAULT_1_PRIVATE",
  phase: "PHASE_1_FOUNDATION",
  diagnosticLabellingPermitted: false,
  fixedLearningStylesPermitted: false,
  implemented: [
    "Server-authorised StudentProfile and mastery snapshot queries",
    "Synthetic onboarding profile update (non-diagnostic preferences)",
    "Learning history and mastery estimate summaries",
  ],
  notYetImplemented: [
    "Temporal mastery decay & spaced-repetition scheduler",
    "Automated cross-topic misconception inference",
  ],
});

export async function getStudentDashboardData(
  session: AuthSession,
  studentProfileId: string
) {
  await assertCanAccessStudent(session, studentProfileId, "READ_PROFILE");

  const profile = await withVault1RuntimeRole(
    { studentProfileId },
    async (tx) =>
      tx.studentProfile.findUnique({
        where: { id: studentProfileId },
        include: {
          account: {
            select: {
              id: true,
              displayName: true,
              email: true,
              role: true,
              isSynthetic: true,
            },
          },
          subjects: {
            include: {
              objectives: { where: { isActive: true } },
              masteryEstimates: true,
              assessments: { orderBy: { dueDate: "asc" } },
              _count: {
                select: { resources: true, studySessions: true },
              },
            },
            orderBy: { name: "asc" },
          },
          assessments: {
            include: { subject: { select: { id: true, name: true, code: true } } },
            orderBy: { dueDate: "asc" },
          },
          studySessions: {
            include: {
              subject: { select: { id: true, name: true, code: true } },
              objective: { select: { id: true, title: true, code: true } },
            },
            orderBy: { startedAt: "desc" },
            take: 10,
          },
          learningOutcomes: {
            include: {
              subject: { select: { id: true, name: true, code: true } },
              objective: { select: { id: true, title: true } },
            },
            orderBy: { recordedAt: "desc" },
            take: 20,
          },
          masteryEstimates: {
            include: {
              subject: { select: { id: true, name: true, code: true } },
              objective: {
                select: { id: true, code: true, title: true, strand: true },
              },
            },
            orderBy: { masteryLevel: "asc" },
          },
          researchEligibility: true,
        },
      })
  );

  if (!profile) {
    throw new AuthorizationError("Student profile not found.", 404, "NOT_FOUND");
  }

  return profile;
}

export interface SaveSyntheticOnboardingInput {
  studentProfileId: string;
  educationalStage: EducationalStage;
  ageBand: AgeBand;
  country: string;
  curriculumFramework: string;
  subjects: Array<{ name: string; code: string; targetLevel: string }>;
  learningGoals: string[];
  upcomingAssessments: Array<{
    subjectName: string;
    title: string;
    assessmentType: string;
    dueDate: string;
  }>;
  preferredInteractionMethods: string[];
  optionalSupportPreferences: string[];
}

export async function saveSyntheticOnboarding(
  session: AuthSession,
  input: SaveSyntheticOnboardingInput
) {
  await assertCanAccessStudent(session, input.studentProfileId, "WRITE_PROFILE");

  const guardianApprovalRequired = input.ageBand !== "AGE_18_PLUS";

  const updatedProfile = await prisma.studentProfile.update({
    where: { id: input.studentProfileId },
    data: {
      educationalStage: input.educationalStage,
      ageBand: input.ageBand,
      country: input.country,
      curriculumFramework: input.curriculumFramework,
      learningGoals: input.learningGoals as Prisma.InputJsonValue,
      preferredInteractionMethods:
        input.preferredInteractionMethods as Prisma.InputJsonValue,
      optionalSupportPreferences:
        input.optionalSupportPreferences as Prisma.InputJsonValue,
      guardianApprovalRequired,
      onboardingCompleted: true,
    },
  });

  // Add any newly declared synthetic subjects that do not yet exist
  const existingSubjects = await prisma.subject.findMany({
    where: { studentProfileId: input.studentProfileId },
  });
  const existingCodes = new Set(existingSubjects.map((s) => s.code.toLowerCase()));

  for (const subj of input.subjects) {
    if (!existingCodes.has(subj.code.toLowerCase())) {
      const createdSubject = await prisma.subject.create({
        data: {
          studentProfileId: input.studentProfileId,
          name: subj.name,
          code: subj.code,
          curriculumFramework: input.curriculumFramework,
          educationalStage: input.educationalStage,
          targetLevel: subj.targetLevel,
        },
      });
      await prisma.curriculumObjective.create({
        data: {
          subjectId: createdSubject.id,
          code: `${subj.code}-OBJ1`,
          title: `Core foundations in ${subj.name}`,
          description: `Curriculum-bounded introductory objective for ${subj.name} (${input.curriculumFramework}).`,
          strand: "Foundations",
          approvedMethods: ["Curriculum-approved step-by-step reasoning"],
          prohibitedShortcuts: ["Skipping intermediate justification steps"],
        },
      });
    }
  }

  // Create any newly submitted upcoming assessments
  if (input.upcomingAssessments.length > 0) {
    const allSubjects = await prisma.subject.findMany({
      where: { studentProfileId: input.studentProfileId },
    });
    for (const item of input.upcomingAssessments) {
      const matched =
        allSubjects.find(
          (s) => s.name.toLowerCase() === item.subjectName.toLowerCase()
        ) ?? allSubjects[0];
      if (!matched) continue;
      const parsedDate = new Date(item.dueDate);
      if (Number.isNaN(parsedDate.getTime())) continue;

      const duplicate = await prisma.assessment.findFirst({
        where: {
          studentProfileId: input.studentProfileId,
          subjectId: matched.id,
          title: item.title,
        },
      });
      if (!duplicate) {
        await prisma.assessment.create({
          data: {
            studentProfileId: input.studentProfileId,
            subjectId: matched.id,
            title: item.title,
            assessmentType: item.assessmentType,
            dueDate: parsedDate,
            status: "UPCOMING",
          },
        });
      }
    }
  }

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetStudentId: input.studentProfileId,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action: "SYNTHETIC_ONBOARDING_UPDATED",
    resourceType: "StudentProfile",
    resourceId: updatedProfile.id,
    outcome: AuditOutcome.ALLOWED,
    metadata: {
      educationalStage: input.educationalStage,
      ageBand: input.ageBand,
      guardianApprovalRequired,
    },
  });

  return updatedProfile;
}
