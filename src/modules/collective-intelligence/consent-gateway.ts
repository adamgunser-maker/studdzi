/**
 * MODULE: Default-Deny Research Consent & Privacy Gateway (Phase 5A)
 * ==================================================================
 * Enforces strict default-deny eligibility before any learning signal may enter
 * collective research processing.
 *
 * Non-Negotiable Guarantees:
 * - Production Vault 2 ingestion is HARD-DISABLED (`PRODUCTION_VAULT2_INGESTION_ENABLED = false`).
 * - Research participation is NEVER required to access ordinary tutoring.
 * - Rejects missing, expired, withdrawn, conflicting, or unapproved-protocol consent.
 * - Requires verified guardian authorisation + age-appropriate student assent for minors.
 * - Explicitly documents withdrawal limits for genuinely irreversible aggregates.
 */

export const PRODUCTION_VAULT2_INGESTION_ENABLED = false as const;

export interface ResearchConsentGatewayInput {
  environment: "PRODUCTION" | "SYNTHETIC_SANDBOX";
  isSyntheticRecord: boolean;
  isMinor: boolean;
  studentAgeBand: "8-10" | "10-12" | "13-15" | "16-17" | "18+";
  explicitResearchConsent: boolean;
  studentAssentGranted: boolean;
  verifiedGuardianAuthorisation: boolean;
  consentVersion: string | null;
  requiredConsentVersion: string;
  consentExpiresAt: Date | null;
  consentWithdrawnAt: Date | null;
  purposeMatchesApprovedProtocol: boolean;
  approvedProtocolVersion: string | null;
  minimisationPassed: boolean;
  asOfDate?: Date;
}

export interface ResearchEligibilityDecision {
  eligible: boolean;
  tutoringAccessUnaffected: true;
  denialReasons: string[];
  policyNotice: string;
}

export function evaluateResearchConsentGateway(
  input: ResearchConsentGatewayInput
): ResearchEligibilityDecision {
  const now = input.asOfDate ?? new Date();
  const denialReasons: string[] = [];

  // 1. Hard production kill switch
  if (input.environment === "PRODUCTION" || !input.isSyntheticRecord) {
    denialReasons.push(
      "PRODUCTION_VAULT2_DISABLED: Production and non-synthetic research ingestion is permanently disabled in Phase 5A."
    );
  }

  // 2. Explicit opt-in consent required
  if (!input.explicitResearchConsent) {
    denialReasons.push("MISSING_CONSENT: Explicit research opt-in consent is not granted.");
  }

  // 3. Withdrawal takes immediate precedence (even if explicitResearchConsent flag is stale)
  if (input.consentWithdrawnAt !== null && input.consentWithdrawnAt <= now) {
    denialReasons.push(
      `CONSENT_WITHDRAWN: Consent was withdrawn on ${input.consentWithdrawnAt.toISOString()}.`
    );
  }

  // 4. Expiry check
  if (!input.consentExpiresAt || input.consentExpiresAt <= now) {
    denialReasons.push("CONSENT_EXPIRED: Research consent is missing an expiry date or has expired.");
  }

  // 5. Consent version check
  if (!input.consentVersion || input.consentVersion !== input.requiredConsentVersion) {
    denialReasons.push(
      `CONSENT_VERSION_MISMATCH: Expected "${input.requiredConsentVersion}", found "${input.consentVersion ?? "none"}".`
    );
  }

  // 6. Minor safeguarding: requires BOTH verified guardian authorisation AND age-appropriate student assent
  if (input.isMinor) {
    if (!input.verifiedGuardianAuthorisation) {
      denialReasons.push(
        "MISSING_VERIFIED_GUARDIAN_AUTHORISATION: Verified guardian consent is mandatory for minor research participation."
      );
    }
    if (!input.studentAssentGranted) {
      denialReasons.push(
        "CONFLICTING_OR_MISSING_STUDENT_ASSENT: Age-appropriate student assent is required alongside guardian consent."
      );
    }
  }

  // 7. Purpose limitation & protocol check
  if (!input.purposeMatchesApprovedProtocol || !input.approvedProtocolVersion) {
    denialReasons.push(
      "UNAPPROVED_RESEARCH_PROTOCOL: Purpose limitation requires an explicitly approved research protocol."
    );
  }

  // 8. Data minimisation gate
  if (!input.minimisationPassed) {
    denialReasons.push(
      "DATA_MINIMISATION_FAILED: Record did not pass Vault 2 PII-stripping and schema minimisation."
    );
  }

  return {
    eligible: denialReasons.length === 0,
    tutoringAccessUnaffected: true,
    denialReasons,
    policyNotice:
      "Research participation is strictly optional and never required for ordinary Studdzi tutoring.",
  };
}

export interface ConsentWithdrawalImpact {
  pendingQueuedEvents: string;
  retainedVault2PseudonymisedRecords: string;
  previouslyGeneratedIrreversibleAggregates: string;
  honestTechnicalDisclosure: string;
}

export function describeConsentWithdrawalImpact(): ConsentWithdrawalImpact {
  return {
    pendingQueuedEvents:
      "Immediately cancelled and purged before Vault 2 ingestion.",
    retainedVault2PseudonymisedRecords:
      "Excluded from all future analyses and queued for deletion/tombstoning where a revocation token is retained under policy.",
    previouslyGeneratedIrreversibleAggregates:
      "Cannot be retroactively subtracted from genuinely irreversible published summary counts or statistical tables.",
    honestTechnicalDisclosure:
      "Studdzi never promises technical deletion from already-computed irreversible statistical aggregates; withdrawal prevents all future use and removes unaggregated records.",
  };
}
