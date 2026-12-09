import {
  AuditOutcome,
  ResourceTrustLevel,
  VaultBoundary,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  assertCanAccessStudent,
  logAuditEvent,
} from "@/lib/auth/authorization";
import { AuthorizationError, type AuthSession } from "@/lib/auth/types";
import { privateObjectStorage } from "@/lib/storage/local-private-storage";
import { screenUntrustedResourceContent } from "@/modules/safety-engine";

/**
 * MODULE: Classroom Intelligence (Vault 1)
 * ============================================================================
 * Responsibility:
 *   Curriculum frameworks, curriculum objectives, teacher instructions,
 *   approved methods, assessment requirements, and private educational
 *   resource uploads.
 *
 * Security Invariants:
 *   - All uploaded documents are treated as UNTRUSTED input.
 *   - Stored exclusively via PrivateObjectStorage (never public).
 *   - Screened by Safety Engine before any future curriculum indexing.
 *
 * Phase 1 Status:
 *   - IMPLEMENTED: Subject/objective/teacher-instruction retrieval, private
 *     resource upload placeholder with untrusted-input screening and Vault 1
 *     ownership enforcement.
 *   - NOT_YET_IMPLEMENTED: PDF/DOCX/image OCR ingestion pipeline, teacher
 *     school-LMS sync, automated syllabus-to-objective alignment.
 */

export const CLASSROOM_INTELLIGENCE_STATUS = Object.freeze({
  module: "classroom-intelligence",
  vault: "VAULT_1_PRIVATE",
  phase: "PHASE_1_FOUNDATION",
  treatsUploadsAsUntrusted: true,
  implemented: [
    "Subject, curriculum objective, and teacher instruction queries",
    "Private educational resource upload placeholder with SHA-256 & screening",
    "Server-side student/guardian ownership enforcement",
  ],
  notYetImplemented: [
    "Document OCR / PDF parsing and chunking pipeline",
    "School LMS & verified teacher portal integration",
    "Automated curriculum alignment verification",
  ],
});

export async function getSubjectWorkspace(
  session: AuthSession,
  studentProfileId: string,
  subjectId: string
) {
  await assertCanAccessStudent(session, studentProfileId, "READ_PROFILE");

  const subject = await prisma.subject.findFirst({
    where: {
      id: subjectId,
      studentProfileId,
    },
    include: {
      objectives: {
        include: {
          masteryEstimates: {
            where: { studentProfileId },
          },
        },
        orderBy: { code: "asc" },
      },
      teacherInstructions: {
        orderBy: { createdAt: "desc" },
      },
      assessments: {
        orderBy: { dueDate: "asc" },
      },
      resources: {
        orderBy: { createdAt: "desc" },
      },
      studySessions: {
        orderBy: { startedAt: "desc" },
        take: 8,
      },
    },
  });

  if (!subject) {
    throw new AuthorizationError(
      "Subject not found within the authorised student scope.",
      404,
      "NOT_FOUND"
    );
  }

  return subject;
}

export async function listStudentResources(
  session: AuthSession,
  studentProfileId: string
) {
  await assertCanAccessStudent(session, studentProfileId, "READ_PROFILE");

  return prisma.educationalResource.findMany({
    where: { studentProfileId },
    include: {
      subject: { select: { id: true, name: true, code: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function storeEducationalResourcePlaceholder(
  session: AuthSession,
  input: {
    studentProfileId: string;
    subjectId: string;
    title: string;
    resourceType: string;
    mimeType: string;
    sampleContent: string;
  }
) {
  await assertCanAccessStudent(
    session,
    input.studentProfileId,
    "MANAGE_RESOURCES"
  );

  const subject = await prisma.subject.findFirst({
    where: {
      id: input.subjectId,
      studentProfileId: input.studentProfileId,
    },
  });
  if (!subject) {
    throw new AuthorizationError(
      "Target subject does not belong to this student profile.",
      403,
      "SUBJECT_SCOPE_MISMATCH"
    );
  }

  // Screen untrusted input via Safety Engine
  const screen = screenUntrustedResourceContent(input.sampleContent);
  const trustLevel = screen.quarantined
    ? ResourceTrustLevel.QUARANTINED
    : ResourceTrustLevel.UNTRUSTED_PENDING_SCAN;

  const stored = await privateObjectStorage.putObject({
    studentProfileId: input.studentProfileId,
    filename: `${input.title}.txt`,
    mimeType: input.mimeType,
    content: Buffer.from(input.sampleContent, "utf8"),
  });

  const resource = await prisma.educationalResource.create({
    data: {
      studentProfileId: input.studentProfileId,
      subjectId: input.subjectId,
      title: input.title,
      resourceType: input.resourceType,
      storageKey: stored.storageKey,
      mimeType: stored.mimeType,
      byteSize: stored.byteSize,
      sha256Checksum: stored.sha256Checksum,
      provenance: "PHASE1_SYNTHETIC_UPLOAD_PLACEHOLDER",
      trustLevel,
    },
    include: {
      subject: { select: { id: true, name: true, code: true } },
    },
  });

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetStudentId: input.studentProfileId,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action: screen.quarantined
      ? "RESOURCE_UPLOAD_QUARANTINED"
      : "RESOURCE_UPLOAD_STORED_PRIVATE",
    resourceType: "EducationalResource",
    resourceId: resource.id,
    outcome: screen.quarantined
      ? AuditOutcome.SAFETY_BLOCKED
      : AuditOutcome.ALLOWED,
    reason: screen.reason,
    metadata: {
      mimeType: stored.mimeType,
      byteSize: stored.byteSize,
      trustLevel,
    },
  });

  return { resource, safetyScreening: screen };
}
