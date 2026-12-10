# Studdzi Research Consent Policy & Default-Deny Gateway (Phase 5A)

Implemented in `src/modules/collective-intelligence/consent-gateway.ts` (`evaluateResearchConsentGateway`, `PRODUCTION_VAULT2_INGESTION_ENABLED = false`).

## 1. Default-Deny Eligibility Criteria
1. Production and non-synthetic ingestion are hard-disabled in Phase 5A.
2. Explicit opt-in research consent required — **never** required for ordinary tutoring (`tutoringAccessUnaffected: true`).
3. Minors (< 18) require **both** verified guardian authorisation **and** age-appropriate student assent; any conflict denies eligibility.
4. Enforces consent version match, non-expired expiry date, immediate withdrawal precedence, approved research protocol purpose limitation, and data minimisation.

## 2. Honest Consent Withdrawal Impact (`describeConsentWithdrawalImpact`)
- **Pending queued events:** Immediately cancelled and purged before Vault 2 ingestion.
- **Retained pseudonymised Vault 2 records:** Excluded from all future analyses and queued for deletion/tombstoning.
- **Previously generated irreversible aggregates:** Cannot be retroactively subtracted from genuinely irreversible published summary counts or statistical tables — Studdzi never promises technically impossible deletion from irreversible aggregates.
