import type { PilotAgeSubBand } from "@/modules/pilot/pilot-scope-config";

/**
 * MODULE: Synthetic Guardian Identity & Consent Workflow (Phase 6A Section 5)
 * ============================================================================
 * Explicit-state, fail-closed workflow covering:
 * - Guardian account creation & identity verification state (SIMULATED ONLY)
 * - Student invitation & age-band confirmation (8–9, 10–11, 12–13)
 * - Guardian relationship verification
 * - Required privacy notices
 * - Separate tutoring consent vs optional research consent (default OFF)
 * - Age-appropriate student assent
 * - Consent versioning, expiry, withdrawal, account suspension, deletion requests
 *
 * DISCLAIMER: Simulated guardian verification in this sandbox is NOT a legally
 * sufficient real-world parental verification method.
 */

export type GuardianVerificationState =
  | "UNVERIFIED"
  | "EMAIL_ONLY_INSUFFICIENT"
  | "SIMULATED_SYNTHETIC_VERIFIED"
  | "EXTERNALLY_VERIFIED_FUTURE";

export type RelationshipVerificationState =
  | "UNVERIFIED"
  | "SIMULATED_SYNTHETIC_CONFIRMED"
  | "EXTERNALLY_CONFIRMED_FUTURE";

export type ConsentLifecycleStatus =
  | "PENDING_VERIFICATION"
  | "ACTIVE_TUTORING_ONLY"
  | "ACTIVE_TUTORING_AND_RESEARCH_SANDBOX"
  | "WITHDRAWN"
  | "EXPIRED"
  | "SUSPENDED"
  | "DELETION_REQUESTED";

export interface GuardianConsentStateRecord {
  guardianAccountId: string;
  studentProfileId: string;
  isSyntheticRecord: boolean;
  invitationCodeValid: boolean;
  guardianVerificationState: GuardianVerificationState;
  relationshipVerificationState: RelationshipVerificationState;
  studentAgeSubBand: PilotAgeSubBand;
  privacyNoticeAcceptedVersion: string | null;
  requiredPrivacyNoticeVersion: string;
  tutoringConsentGranted: boolean;
  studentAssentGranted: boolean;
  /** Strictly separate from tutoring consent — NEVER required for tutoring */
  optionalResearchConsentGranted: boolean;
  consentVersion: string;
  requiredConsentVersion: string;
  consentExpiresAt: Date;
  consentWithdrawnAt: Date | null;
  accountSuspended: boolean;
  deletionRequestedAt: Date | null;
  asOfDate?: Date;
}

export interface ConsentEligibilityDecision {
  tutoringEligible: boolean;
  researchEligible: boolean;
  lifecycleStatus: ConsentLifecycleStatus;
  denialReasons: string[];
  isSimulatedVerificationOnly: true;
  legalSufficiencyDisclaimer: string;
}

export function evaluateGuardianConsentWorkflow(
  record: GuardianConsentStateRecord
): ConsentEligibilityDecision {
  const now = record.asOfDate ?? new Date();
  const denialReasons: string[] = [];

  if (!record.isSyntheticRecord) {
    denialReasons.push("REAL_STUDENT_PARTICIPATION_DISABLED_IN_PHASE_6A");
  }
  if (!record.invitationCodeValid) {
    denialReasons.push("VALID_PILOT_INVITATION_REQUIRED");
  }
  if (record.deletionRequestedAt !== null) {
    denialReasons.push("DATA_DELETION_REQUESTED");
  }
  if (record.accountSuspended) {
    denialReasons.push("ACCOUNT_SUSPENDED");
  }
  if (record.consentWithdrawnAt !== null) {
    denialReasons.push("CONSENT_WITHDRAWN");
  }
  if (record.consentExpiresAt.getTime() <= now.getTime()) {
    denialReasons.push("CONSENT_EXPIRED");
  }
  if (
    record.guardianVerificationState === "UNVERIFIED" ||
    record.guardianVerificationState === "EMAIL_ONLY_INSUFFICIENT"
  ) {
    denialReasons.push("GUARDIAN_IDENTITY_NOT_VERIFIED_BEYOND_EMAIL");
  }
  if (record.relationshipVerificationState === "UNVERIFIED") {
    denialReasons.push("GUARDIAN_RELATIONSHIP_UNVERIFIED");
  }
  if (record.privacyNoticeAcceptedVersion !== record.requiredPrivacyNoticeVersion) {
    denialReasons.push("PRIVACY_NOTICE_VERSION_UNACCEPTED");
  }
  if (record.consentVersion !== record.requiredConsentVersion) {
    denialReasons.push("CONSENT_VERSION_OUTDATED");
  }
  if (!record.tutoringConsentGranted) {
    denialReasons.push("EXPLICIT_TUTORING_CONSENT_MISSING");
  }
  if (!record.studentAssentGranted) {
    denialReasons.push("AGE_APPROPRIATE_STUDENT_ASSENT_MISSING");
  }

  const tutoringEligible = denialReasons.length === 0;
  // Production Vault 2 research ingestion remains hard-disabled in Phase 6A regardless of opt-in
  const researchEligible = false;

  let lifecycleStatus: ConsentLifecycleStatus = "PENDING_VERIFICATION";
  if (record.deletionRequestedAt) lifecycleStatus = "DELETION_REQUESTED";
  else if (record.accountSuspended) lifecycleStatus = "SUSPENDED";
  else if (record.consentWithdrawnAt) lifecycleStatus = "WITHDRAWN";
  else if (record.consentExpiresAt.getTime() <= now.getTime()) lifecycleStatus = "EXPIRED";
  else if (tutoringEligible) lifecycleStatus = "ACTIVE_TUTORING_ONLY";

  return {
    tutoringEligible,
    researchEligible,
    lifecycleStatus,
    denialReasons,
    isSimulatedVerificationOnly: true,
    legalSufficiencyDisclaimer:
      "Simulated synthetic guardian verification only — NOT a legally sufficient real-world parental identity check; requires NZ/international legal review before any real pilot.",
  };
}
