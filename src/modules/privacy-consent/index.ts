import {
  AuditOutcome,
  ConsentStatus,
  ConsentType,
  GovernanceRequestStatus,
  GovernanceRequestType,
  Role,
  VaultBoundary,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  assertCanAccessStudent,
  logAuditEvent,
} from "@/lib/auth/authorization";
import { AuthorizationError, type AuthSession } from "@/lib/auth/types";

/**
 * MODULE: Privacy and Consent Engine
 * ============================================================================
 * Responsibility:
 *   Manages versioned consents, guardian supervision permissions, research
 *   participation opt-in (disabled by default), consent withdrawal, data
 *   retention settings, portability/export requests, deletion requests, and
 *   audit logging.
 *
 * Phase 1 Status:
 *   - IMPLEMENTED: Consent record versioning, withdrawal, research opt-in
 *     gating (with guardian enforcement for minors), export/deletion request
 *     intake, and Vault 1 audit logging.
 *   - NOT_YET_IMPLEMENTED: Automated data-export archive generation, hard
 *     cryptographic erasure jobs across backups, jurisdiction-specific legal
 *     verification (COPPA/GDPR-K/NZ Privacy Act/Australian Privacy Act).
 */

export const PRIVACY_CONSENT_STATUS = Object.freeze({
  module: "privacy-consent",
  phase: "PHASE_1_FOUNDATION",
  researchDefaultOptIn: false,
  legalReviewStatus: "PENDING_PROFESSIONAL_LEGAL_REVIEW",
  implemented: [
    "Versioned ConsentRecord creation and withdrawal",
    "ResearchEligibility opt-in gate (default false, guardian required for minors)",
    "DataGovernanceRequest intake for export, deletion, and retention review",
    "Immutable AuditEvent logging for privacy actions",
  ],
  notYetImplemented: [
    "Automated machine-readable data portability bundle generator",
    "Scheduled retention expiry purge worker",
    "Verified guardian identity proofing (KYC/school SSO)",
  ],
});

export async function getPrivacySnapshotForStudent(
  session: AuthSession,
  studentProfileId: string
) {
  await assertCanAccessStudent(session, studentProfileId, "READ_PROFILE");

  const profile = await prisma.studentProfile.findUnique({
    where: { id: studentProfileId },
    include: {
      account: {
        select: {
          id: true,
          email: true,
          displayName: true,
          role: true,
          isSynthetic: true,
        },
      },
      researchEligibility: true,
      consentRecords: {
        orderBy: { createdAt: "desc" },
        include: {
          grantedByAccount: {
            select: { displayName: true, role: true },
          },
        },
      },
      governanceRequests: {
        orderBy: { requestedAt: "desc" },
      },
      guardianRelationships: {
        include: {
          guardianAccount: {
            select: { id: true, displayName: true, email: true },
          },
        },
      },
    },
  });

  if (!profile) {
    throw new AuthorizationError("Student profile not found.", 404, "NOT_FOUND");
  }

  const auditEvents = await prisma.auditEvent.findMany({
    where: {
      OR: [
        { targetStudentId: studentProfileId },
        { actorAccountId: profile.accountId },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return { profile, auditEvents };
}

export async function updateResearchParticipation(
  session: AuthSession,
  input: {
    studentProfileId: string;
    researchOptIn: boolean;
    policyVersion: string;
  }
) {
  await assertCanAccessStudent(
    session,
    input.studentProfileId,
    "MANAGE_CONSENT"
  );

  const profile = await prisma.studentProfile.findUnique({
    where: { id: input.studentProfileId },
  });

  if (!profile) {
    throw new AuthorizationError("Student profile not found.", 404, "NOT_FOUND");
  }

  // Minors (guardianApprovalRequired) cannot opt into research without a GUARDIAN or ADMIN
  if (
    input.researchOptIn &&
    profile.guardianApprovalRequired &&
    session.role === Role.STUDENT
  ) {
    await logAuditEvent({
      actorAccountId: session.accountId,
      actorRole: session.role,
      targetStudentId: profile.id,
      vaultBoundary: VaultBoundary.VAULT_2_RESEARCH,
      action: "RESEARCH_OPT_IN_REJECTED_MINOR_WITHOUT_GUARDIAN",
      resourceType: "ResearchEligibility",
      resourceId: profile.id,
      outcome: AuditOutcome.DENIED,
      reason:
        "Minor student cannot enable research participation without guardian co-signature",
    });
    throw new AuthorizationError(
      "Guardian approval is required to enable optional research participation for this age band.",
      403,
      "GUARDIAN_APPROVAL_REQUIRED"
    );
  }

  const guardianCoSigned =
    input.researchOptIn &&
    (session.role === Role.GUARDIAN || !profile.guardianApprovalRequired);

  const updated = await prisma.researchEligibility.upsert({
    where: { studentProfileId: profile.id },
    update: {
      researchOptIn: input.researchOptIn,
      guardianCoSigned,
      consentPolicyVersion: input.researchOptIn ? input.policyVersion : null,
      pseudonymousCohortToken: null, // Phase 1: Vault 2 collection remains disabled
      lastReviewedAt: new Date(),
    },
    create: {
      studentProfileId: profile.id,
      researchOptIn: input.researchOptIn,
      guardianCoSigned,
      consentPolicyVersion: input.researchOptIn ? input.policyVersion : null,
      pseudonymousCohortToken: null,
      lastReviewedAt: new Date(),
    },
  });

  await prisma.consentRecord.create({
    data: {
      accountId: profile.accountId,
      studentProfileId: profile.id,
      grantedByAccountId: session.accountId,
      consentType: ConsentType.RESEARCH_PARTICIPATION,
      policyVersion: input.policyVersion,
      status: input.researchOptIn
        ? ConsentStatus.GRANTED
        : ConsentStatus.WITHDRAWN,
      provenance: `PHASE1_PRIVACY_UI_${session.role}`,
      withdrawnAt: input.researchOptIn ? null : new Date(),
    },
  });

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetAccountId: profile.accountId,
    targetStudentId: profile.id,
    vaultBoundary: VaultBoundary.VAULT_2_RESEARCH,
    action: input.researchOptIn
      ? "RESEARCH_PARTICIPATION_OPTED_IN_RECORDED"
      : "RESEARCH_PARTICIPATION_WITHDRAWN",
    resourceType: "ResearchEligibility",
    resourceId: updated.id,
    outcome: AuditOutcome.ALLOWED,
    reason: "Phase 1 collective ingestion remains disabled even if opted in",
  });

  return updated;
}

export async function createGovernanceRequest(
  session: AuthSession,
  input: {
    studentProfileId: string;
    requestType: GovernanceRequestType;
    notes?: string;
  }
) {
  await assertCanAccessStudent(
    session,
    input.studentProfileId,
    "MANAGE_CONSENT"
  );

  const profile = await prisma.studentProfile.findUnique({
    where: { id: input.studentProfileId },
  });
  if (!profile) {
    throw new AuthorizationError("Student profile not found.", 404, "NOT_FOUND");
  }

  const req = await prisma.dataGovernanceRequest.create({
    data: {
      accountId: profile.accountId,
      studentProfileId: profile.id,
      requestType: input.requestType,
      status: GovernanceRequestStatus.REQUESTED,
      notes: input.notes ?? "Logged via Phase 1 Privacy & Consent settings.",
    },
  });

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetAccountId: profile.accountId,
    targetStudentId: profile.id,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action: `GOVERNANCE_REQUEST_${input.requestType}`,
    resourceType: "DataGovernanceRequest",
    resourceId: req.id,
    outcome: AuditOutcome.ALLOWED,
  });

  return req;
}

export async function withdrawConsentRecord(
  session: AuthSession,
  consentRecordId: string
) {
  const existing = await prisma.consentRecord.findUnique({
    where: { id: consentRecordId },
  });
  if (!existing || !existing.studentProfileId) {
    throw new AuthorizationError("Consent record not found.", 404, "NOT_FOUND");
  }

  await assertCanAccessStudent(
    session,
    existing.studentProfileId,
    "MANAGE_CONSENT"
  );

  const updated = await prisma.consentRecord.update({
    where: { id: consentRecordId },
    data: {
      status: ConsentStatus.WITHDRAWN,
      withdrawnAt: new Date(),
    },
  });

  await logAuditEvent({
    actorAccountId: session.accountId,
    actorRole: session.role,
    targetAccountId: existing.accountId,
    targetStudentId: existing.studentProfileId,
    vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
    action: "CONSENT_WITHDRAWN",
    resourceType: "ConsentRecord",
    resourceId: updated.id,
    outcome: AuditOutcome.ALLOWED,
  });

  return updated;
}
