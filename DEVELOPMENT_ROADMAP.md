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

## Phase 4A — Adaptive Learning Intelligence (Completed · Synthetic Sandbox)

- Longitudinal Vault 1 Student Intelligence Engine separating observed facts from inferred mastery/uncertainty estimates (non-diagnostic, no permanent learning styles).
- Upgraded deterministic Adaptive SLM (`slm-adaptive-deterministic-0.4.0`) with strategy switching on stalled approaches, controlled synthetic exploration, and explicit correlational disclaimers.
- 7-state Mastery & Conservative Spaced-Repetition Retention engine (never erases prior mastery; increases uncertainty to schedule retrieval checks).
- 10-step Adaptive Study Relays with 9-part structured reviews, optional student feedback, and Dynamic Assessment Preparation Planner (skips re-teaching freshly demonstrated independent topics).
- Corrected 5-class Multimodal Evaluation Framework + 11 fictional image fixtures with ground-truth annotations, and 64-scenario Expanded Educational Benchmark Suite with blinded educator review packets (zero paid API calls in Phase 4A).
- Dedicated least-privilege PostgreSQL roles (`studdzi_audit_writer` INSERT-only on `AuditEvent`, `studdzi_auth_reader` SELECT-only on auth tables, Vault 3 eval grants, Vault 1 RLS on `StrategyDecisionLog` & `StudyRelay`).

## Phase 4B — Controlled Expanded Multimodal & Multi-Model Live Evaluation (Planned · Awaiting Approval)

- Execute controlled, budget-capped live runs across the 11 multimodal fixtures and a representative slice of the 64-scenario benchmark with blinded human educator scoring.
- Advance managed production identity (OIDC/SAML/Clerk), verified guardian identity proofing, physical three-vault separation, encrypted cloud object storage, production malware scanning, and legal/safeguarding sign-off before any supervised real-student pilot.
