# Guardian Identity & Consent Workflow (Phase 6A Section 5)

- **Implemented (Simulated Synthetic Workflow):** `src/modules/guardian-consent/workflow.ts` (`evaluateGuardianConsentWorkflow`) implements fail-closed eligibility across all 14 steps:
  1. Guardian account creation & invitation-only code check.
  2. Explicit `GuardianVerificationState` (`UNVERIFIED` and `EMAIL_ONLY_INSUFFICIENT` both fail closed).
  3. Student invitation & age sub-band confirmation (`8-9`, `10-11`, `12-13` for NZ Years 4–9; extensible to all ages).
  4. Guardian relationship verification (`UNVERIFIED` fails closed).
  5. Versioned New Zealand privacy notice acceptance.
  6. **Separate explicit tutoring consent** vs **optional research consent** (production Vault 2 research remains hard-disabled `researchEligible: false` in Phase 6A; research is NEVER a condition of tutoring).
  7. Age-appropriate student assent (mandatory for ages 8–13).
  8. Consent version check, expiry enforcement, immediate withdrawal precedence, account suspension, and deletion request blocking.
- **Explicit Disclaimer:** Simulated guardian verification in this sandbox is **NOT** a legally sufficient real-world parental identity check. External legal review under the **New Zealand Privacy Act 2020** (and future AU/UK AADC/US COPPA-FERPA) is mandatory before any real-student onboarding.
