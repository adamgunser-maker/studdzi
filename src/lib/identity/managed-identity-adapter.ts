import type { Role } from "@prisma/client";
import { AuthorizationError } from "@/lib/auth/types";

/**
 * MODULE: Provider-Independent Managed Identity Adapter (Phase 6A Section 4)
 * ==========================================================================
 * Decouples Studdzi authentication, invitation-only onboarding, guardian-managed
 * accounts, and admin MFA enforcement from any single identity vendor (proposed:
 * Clerk; alternatives: Auth0, Microsoft Entra External ID, Amazon Cognito).
 *
 * Non-Negotiable Safeguards:
 * - No paid Clerk/Auth0 accounts created without founder approval.
 * - Ordinary email verification is NEVER treated as proof of parental identity.
 * - Preserves existing server-side RBAC (`STUDENT`, `GUARDIAN`, `ADMIN`).
 */

export type IdentityProviderKind =
  | "SYNTHETIC_LOCAL_ADAPTER"
  | "CLERK_PROPOSED_UNPROVISIONED"
  | "AUTH0_ALTERNATIVE"
  | "ENTRA_EXTERNAL_ID_ALTERNATIVE";

export interface ManagedIdentitySession {
  provider: IdentityProviderKind;
  externalSubjectId: string;
  accountId: string;
  role: Role;
  mfaVerified: boolean;
  emailVerified: boolean;
  /** Explicitly distinct from email verification — NEVER derived from emailVerified alone */
  guardianIdentityVerified: boolean;
  invitationCodeUsed: string | null;
}

export interface InvitationValidationResult {
  valid: boolean;
  invitationCode: string;
  pilotCohort: string;
  reason: string | null;
}

export interface IdentityProviderAdapter {
  readonly providerKind: IdentityProviderKind;
  readonly isProductionProvisioned: boolean;
  validatePilotInvitation(code: string): InvitationValidationResult;
  assertAdminMfaSatisfied(session: ManagedIdentitySession): void;
  assertGuardianVerificationNotEmailOnly(session: ManagedIdentitySession): void;
}

const SYNTHETIC_ALLOWLISTED_INVITES = new Set([
  "STUDDZI-NZ-PILOT-SYNTH-2026",
  "STUDDZI-GUARDIAN-INVITE-DEMO",
]);

export class SyntheticLocalIdentityAdapter implements IdentityProviderAdapter {
  public readonly providerKind = "SYNTHETIC_LOCAL_ADAPTER" as const;
  public readonly isProductionProvisioned = false;

  public validatePilotInvitation(code: string): InvitationValidationResult {
    const trimmed = code.trim().toUpperCase();
    if (!SYNTHETIC_ALLOWLISTED_INVITES.has(trimmed)) {
      return {
        valid: false,
        invitationCode: trimmed,
        pilotCohort: "NONE",
        reason: "Pilot onboarding is invitation-only; invitation code is invalid or expired.",
      };
    }
    return {
      valid: true,
      invitationCode: trimmed,
      pilotCohort: "NZ_YEARS_4_TO_9_SYNTHETIC_SANDBOX",
      reason: null,
    };
  }

  public assertAdminMfaSatisfied(session: ManagedIdentitySession): void {
    if (session.role === "ADMIN" && !session.mfaVerified) {
      throw new AuthorizationError(
        "Multi-factor authentication (MFA) is mandatory for administrator sessions.",
        403,
        "ADMIN_MFA_REQUIRED"
      );
    }
  }

  public assertGuardianVerificationNotEmailOnly(session: ManagedIdentitySession): void {
    if (session.role === "GUARDIAN" && !session.guardianIdentityVerified) {
      throw new AuthorizationError(
        "Ordinary email verification does NOT establish parental/guardian identity; verified guardian authorisation is required.",
        403,
        "GUARDIAN_IDENTITY_VERIFICATION_REQUIRED"
      );
    }
  }
}

export const activeIdentityAdapter: IdentityProviderAdapter =
  new SyntheticLocalIdentityAdapter();
