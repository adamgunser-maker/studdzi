import {
  AuditOutcome,
  GuardianLinkStatus,
  Role,
  VaultBoundary,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/db";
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
  await prisma.auditEvent.create({
    data: {
      actorAccountId: input.actorAccountId ?? null,
      actorRole: input.actorRole ?? null,
      targetAccountId: input.targetAccountId ?? null,
      targetStudentId: input.targetStudentId ?? null,
      vaultBoundary: input.vaultBoundary,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId ?? null,
      outcome: input.outcome,
      reason: input.reason ?? null,
      metadataJson: (input.metadata ?? {}) as Prisma.InputJsonValue,
    },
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
  | "MANAGE_RESOURCES";

/**
 * Server-side cross-account access enforcement.
 * Completely independent of any AI prompt or client-side UI state.
 * - STUDENT: may ONLY access their own StudentProfile.
 * - GUARDIAN: may ONLY access StudentProfiles with an ACTIVE GuardianRelationship
 *   that explicitly grants the requested capability.
 * - ADMIN: permitted for platform governance and audit support (logged).
 */
export async function assertCanAccessStudent(
  session: AuthSession | null,
  targetStudentProfileId: string,
  scope: StudentAccessScope
): Promise<void> {
  assertAuthenticated(session);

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
    const link = await prisma.guardianRelationship.findUnique({
      where: {
        guardianAccountId_studentProfileId: {
          guardianAccountId: session.accountId,
          studentProfileId: targetStudentProfileId,
        },
      },
    });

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
