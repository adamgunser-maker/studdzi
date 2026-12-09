# Studdzi Data Governance & Three-Vault Privacy Specification

> **Legal Disclaimer:** This document defines **engineering data-governance requirements** for Phase 1 and future phases. It is **not** a legal opinion or declaration of compliance with GDPR, COPPA, FERPA, the New Zealand Privacy Act 2020, the Australian Privacy Act 1988, or other regional laws. Formal legal counsel must review and approve all policies prior to collecting real user data.

## 1. Three-Vault Architecture

| Vault | Scope | Phase 1 Implementation | Access Boundary |
| --- | --- | --- | --- |
| **Vault 1 (Private)** | Accounts, student profiles, guardian links, subjects, private uploads, assessments, study sessions, mastery estimates, consent records, governance requests, audit events | PostgreSQL tables + `LocalPrivateObjectStorage` (`.studdzi-private-storage/`) | Strictly server-enforced via `assertCanAccessStudent` (own student, verified active guardian, or admin) |
| **Vault 2 (Research)** | Separately permissioned, coarse-banded minimised learning outcomes (`MinimisedResearchOutcome`) | Isolated schema with **zero foreign keys** to Vault 1; collection **disabled** in Phase 1 | Opt-in disabled by default (`researchOptIn = false`); requires guardian co-signature for minors |
| **Vault 3 (Proprietary IP)** | Teaching strategies (`TeachingStrategy`), SLM algorithm specs, model version metadata (`ModelVersionMetadata`) | Isolated schema with **zero Vault 1 PII dependencies** | Independently deployable; read-only to runtime tutoring, governed write access for platform engineering |

## 2. Anonymisation & Training Data Prohibitions

- **Removing names does not make data anonymous.** Quasi-identifiers (rare curriculum combinations, timestamps, school/country pairs, idiosyncratic writing style) can re-identify students. Future Vault 2 ingestion must implement formal k-anonymity, coarse banding, and re-identification risk testing before activation.
- **Strictly Prohibited from General Model Training & Vault 2:**
  - Raw student conversations
  - Uploaded schoolwork or private educational resources
  - Personal information (names, emails, account IDs, guardian details)
  - Medical, clinical, or neurodevelopmental diagnoses (Studdzi does not collect or infer diagnoses)

## 3. Consent Versioning, Withdrawal, Retention & Portability

- **Versioned Consents (`ConsentRecord`):** Every consent grant or withdrawal records `consentType`, `policyVersion`, `grantedByAccountId`, `provenance`, and timestamps.
- **Research Participation:** Controlled via `ResearchEligibility` (`researchOptIn` defaults to `false`). Minors (`guardianApprovalRequired = true`) are blocked server-side from self-enabling research participation without a verified `GUARDIAN` session.
- **Deletion, Export & Retention (`DataGovernanceRequest`):** Students and authorised guardians can submit `EXPORT`, `DELETION`, and `RETENTION_REVIEW` requests, logged in Vault 1 and recorded in `AuditEvent`. Automated export archive generation and hard erasure across backups are scheduled for Phase 2.
- **Audit Logging (`AuditEvent`):** Records access decisions (`ALLOWED`, `DENIED`, `SAFETY_BLOCKED`), vault boundary, actor, and target student ID without logging secrets, passwords, or raw student messages.

## 4. Phase 1 Synthetic-Only Guardrail

- `Account.isSynthetic` is `true` for all Phase 1 accounts.
- `SyntheticSandboxAuthProvider` rejects authentication for any account where `isSynthetic === false` and keeps `realRegistrationEnabled = false`.
