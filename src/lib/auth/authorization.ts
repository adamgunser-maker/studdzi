import {
  AuditOutcome,
  GuardianLinkStatus,
  Role,
  VaultBoundary,
  type Prisma,
} from "@prisma/client";
import {
  withAuditWriterRole,
  withAuthReaderRole,
} from "@/lib/vaults/db-roles";
import { AuthorizationError, type AuthSession } from "./types";

export interface AuditLogInput {
  actorAccountId?: string | null;
  actorRole?: Role | null;
  targetAccountId?: string | null;
  targetStudentId?: string | null;
  vaultBoundary: VaultBoundary;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  outcome: AuditOutcome;
  reason?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Append an immutable audit event to Vault 1.
 * Never log raw student messages, uploaded schoolwork content, passwords, or secrets.
 */
export async function logAuditEvent(input: AuditLogInput): Promise<void> {
  const id = `aud_${crypto.randomUUID().replace(/-/g, "")}`;
  const metadataStr = JSON.stringify(input.metadata ?? {});
  await withAuditWriterRole(async (tx) => {
    await tx.$executeRaw`
      INSERT INTO "AuditEvent" (
        "id",
        "actorAccountId",
        "actorRole",
        "targetAccountId",
        "targetStudentId",
        "vaultBoundary",
        "action",
        "resourceType",
        "resourceId",
        "outcome",
        "reason",
        "metadataJson"
      ) VALUES (
        ${id},
        ${input.actorAccountId ?? null},
        ${input.actorRole ?? null}::"Role",
        ${input.targetAccountId ?? null},
        ${input.targetStudentId ?? null},
        ${input.vaultBoundary}::"VaultBoundary",
        ${input.action},
        ${input.resourceType},
        ${input.resourceId ?? null},
        ${input.outcome}::"AuditOutcome",
        ${input.reason ?? null},
        ${metadataStr}::jsonb
      )
    `;
  });
}

export function assertAuthenticated(
  session: AuthSession | null
): asserts session is AuthSession {
  if (!session) {
    throw new AuthorizationError(
      "Authentication required to access this resource.",
      401,
      "UNAUTHENTICATED"
    );
  }
}

export function assertRole(
  session: AuthSession | null,
  allowedRoles: Role[]
): asserts session is AuthSession {
  assertAuthenticated(session);
  if (!allowedRoles.includes(session.role)) {
    throw new AuthorizationError(
      `Role ${session.role} is not permitted for this operation.`,
      403,
      "INSUFFICIENT_ROLE"
    );
  }
}

export type StudentAccessScope =
  | "READ_PROFILE"
  | "WRITE_PROFILE"
  | "MANAGE_CONSENT"
  | "MANAGE_RESOURCES"
  | "SUBMIT_STUDY_TURN"
  | "RECORD_LEARNING_OUTCOME";

/**
 * Server-side cross-account access enforcement.
 * Completely independent of any AI prompt or client-side UI state.
 * - STUDENT: may ONLY access their own StudentProfile.
 * - GUARDIAN: may ONLY access StudentProfiles with an ACTIVE GuardianRelationship
 *   that explicitly grants the requested capability. Guardians are STRICTLY
 *   PROHIBITED from submitting study turns or recording learning outcomes on
 *   behalf of a student (prevents guardian impersonation).
 * - ADMIN: permitted for platform governance and audit support (logged), but
 *   cannot submit study turns or record learning outcomes as a student.
 */
export async function assertCanAccessStudent(
  session: AuthSession | null,
  targetStudentProfileId: string,
  scope: StudentAccessScope
): Promise<void> {
  assertAuthenticated(session);

  // Student-exclusive actions: neither GUARDIAN nor ADMIN may impersonate a student
  if (scope === "SUBMIT_STUDY_TURN" || scope === "RECORD_LEARNING_OUTCOME") {
    if (
      session.role === Role.STUDENT &&
      session.studentProfileId === targetStudentProfileId
    ) {
      return;
    }
    await logAuditEvent({
      actorAccountId: session.accountId,
      actorRole: session.role,
      targetStudentId: targetStudentProfileId,
      vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
      action: `${session.role}_IMPERSONATION_${scope}_DENIED`,
      resourceType: "StudentProfile",
      resourceId: targetStudentProfileId,
      outcome: AuditOutcome.DENIED,
      reason:
        "Only the authorised student account may submit study turns or record learning outcomes",
    });
    throw new AuthorizationError(
      "Access denied: only the authorised student account may submit study turns or generate learning outcomes.",
      403,
      "STUDENT_EXCLUSIVE_ACTION_DENIED"
    );
  }

  if (session.role === Role.ADMIN) {
    return;
  }

  if (session.role === Role.STUDENT) {
    if (session.studentProfileId === targetStudentProfileId) {
      return;
    }
    await logAuditEvent({
      actorAccountId: session.accountId,
      actorRole: session.role,
      targetStudentId: targetStudentProfileId,
      vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
      action: `STUDENT_CROSS_ACCOUNT_${scope}`,
      resourceType: "StudentProfile",
      resourceId: targetStudentProfileId,
      outcome: AuditOutcome.DENIED,
      reason: "Student attempted to access another student's private record",
    });
    throw new AuthorizationError(
      "Access denied: students cannot access another student's private records.",
      403,
      "CROSS_ACCOUNT_ACCESS_DENIED"
    );
  }

  if (session.role === Role.GUARDIAN) {
    const link = await withAuthReaderRole((tx) =>
      tx.guardianRelationship.findUnique({
        where: {
          guardianAccountId_studentProfileId: {
            guardianAccountId: session.accountId,
            studentProfileId: targetStudentProfileId,
          },
        },
      })
    );

    const permitted =
      link !== null &&
      link.status === GuardianLinkStatus.ACTIVE &&
      ((scope === "READ_PROFILE" && link.canViewProgress) ||
        (scope === "WRITE_PROFILE" && link.canManageConsent) ||
        (scope === "MANAGE_CONSENT" && link.canManageConsent) ||
        (scope === "MANAGE_RESOURCES" && link.canManageResources));

    if (permitted) {
      return;
    }

    await logAuditEvent({
      actorAccountId: session.accountId,
      actorRole: session.role,
      targetStudentId: targetStudentProfileId,
      vaultBoundary: VaultBoundary.VAULT_1_PRIVATE,
      action: `GUARDIAN_UNLINKED_${scope}`,
      resourceType: "StudentProfile",
      resourceId: targetStudentProfileId,
      outcome: AuditOutcome.DENIED,
      reason: "Guardian does not hold an active verified permission for this student",
    });
    throw new AuthorizationError(
      "Access denied: guardian does not have active permission for this student.",
      403,
      "GUARDIAN_ACCESS_DENIED"
    );
  }

  throw new AuthorizationError("Access denied.", 403, "FORBIDDEN");
}
