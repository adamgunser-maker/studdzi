# Studdzi Development Roadmap

> Phase 1 is complete only when all Phase 1 completion criteria pass. Development must **not** proceed automatically to Phase 2 without explicit stakeholder review and approval.

## Phase 1 — Technical Foundation (Current Phase · Implemented)

- Modular TypeScript + Next.js + Tailwind CSS + PostgreSQL + Prisma + Zod + Vitest foundation.
- Three-vault database schema, migrations, and synthetic seed data (`researchOptIn` disabled by default).
- Seven documented core modules (`student-intelligence`, `classroom-intelligence`, `teaching-intelligence`, `slm`, `collective-intelligence`, `safety-engine`, `privacy-consent`).
- Portable abstractions for managed auth, private object storage, and provider-independent AI (using deterministic mocks and synthetic data only).
- 11 responsive UI screens (landing, sandbox auth, synthetic onboarding, student dashboard, subject dashboard, assessments, resource upload placeholder, study session placeholder, learning progress, guardian dashboard, privacy & consent).
- Automated unit, integration, and security test suites.
- Complete Phase 1 technical, safety, governance, IP, licence, and testing documentation.

## Phase 2 — Production Infrastructure, Managed Auth & Hardened Safety (Planned)

- Replace synthetic auth adapter with managed identity provider (OIDC/SAML/Clerk/Auth0) supporting verified guardian identity proofing and school SSO.
- Replace local private storage adapter with encrypted cloud object storage (S3/GCS/R2) + malware scanning + OCR/PDF ingestion pipeline treating all uploads as untrusted.
- Connect vetted zero-data-retention LLM provider(s) behind `AiProvider` with independent ML safety classifiers and third-party red-team verification.
- Physically separate Vault 1, Vault 2, and Vault 3 databases and encryption keys.
- Implement automated data-export portability bundles and cryptographic deletion workers.
- Complete professional legal review (COPPA, GDPR-K, FERPA, NZ/AU Privacy Acts) and child-safety certification before enabling any real student accounts.

## Phase 3 — Proprietary Studdzi Learning Model (SLM) & Validated Research (Planned)

- Stand up offline training and evaluation pipelines for Vault 3 SLM using strictly approved synthetic benchmarks and (only after legal/ethics approval) k-anonymous Vault 2 minimised cohorts.
- Implement automated shadow-deployment validation gates and one-click model rollback.
- Launch institutional/school classroom management and verified teacher portals.

## Phase 4 — Commercial Scale & Enterprise Licensing (Planned)

- Multi-region data residency (NZ, AU, UK, EU, US).
- Subscription billing, school/district licensing, and enterprise SLM API licensing.
- Independent SOC 2 Type II / ISO 27001 security audits.
