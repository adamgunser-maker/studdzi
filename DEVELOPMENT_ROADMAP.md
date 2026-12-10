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

## Phase 4B — Educational Validation, Multimodal Intelligence & Full Student Journey (Completed · Synthetic Sandbox)

- Executed bounded live evaluations on `gpt-6-luna` and `gpt-6.1-sol` across 14 synthetic raster PNG multimodal fixtures (0% hallucinations) and 12 representative Primary/Secondary/University educational scenarios (12/12 deterministic pass, 0 critical safety failures; total Phase 4B spend `$0.063315`, cumulative `$0.140573` of `$2.00`).
- Implemented reproducible 7-day NZ Year 7 simulated journey (Tama Kauri), two contrasting journeys (Aria Patel, Noah Wiremu), interactive `/demo` walkthrough, Adaptive vs Non-Adaptive evaluation (`4/4` vs `0/4` / `1/4`), and expanded 12-category safety red-team.
- Generated blinded Primary, Secondary, and University educator review packets + 13-strategy Pedagogy Library packet (`PENDING_HUMAN_EDUCATOR_REVIEW`), built the Commercial API Cost Model, completed least-privilege PostgreSQL role wiring (`studdzi_auth_reader`, `studdzi_audit_writer`, `studdzi_vault3_ip` + narrow `StudentProfile` SELECT RLS policy), and produced the Production Readiness Checklist.

## Phase 5 — External Review, Production Infrastructure & Pilot Readiness (Planned · Awaiting Approval)

- Collect blinded human educator scores and Pedagogy Library sign-off, complete legal/privacy & specialist child-safeguarding reviews, integrate managed OIDC/SAML identity and verified guardian consent, migrate to physical three-vault databases, encrypted cloud object storage, and production malware scanning before any supervised real-student pilot.
