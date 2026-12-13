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

## Phase 5A — Collective Learning Intelligence & Proprietary Educational Research Engine (Completed · Synthetic Sandbox)

- Phase 4B remediation: PostgreSQL column-level `SELECT` restriction on `StudentProfile` for `studdzi_auth_reader`, bounded high-detail/tiled multimodal extraction policy with fail-closed truncation detection, and separate held-out safeguarding generalisation suite.
- Built the complete synthetic Collective Learning Intelligence stack: `research-signal-v1.0.0` PII-rejecting schema, default-deny Research Consent Gateway (Production Vault 2 hard-disabled), seeded synthetic population generator (100 / 1,000 / 10,000 learners), 15-field Research Protocol Registry, statistical engine with 11-factor misleading-pattern detection (Simpson's paradox, selection bias, assisted-as-independent, missing retention, clustering), minimum-cohort privacy suppression + differencing-query detection, Vault 3 Educational Knowledge Registry (8 states, synthetic deployment blocked), shadow-mode collective-to-individual recommender, and ADMIN-only `/admin/research` workspace ($0.00 Phase 5A API spend).

## Phase 5B — Proprietary Learning Model Prototype, Scientific Validation & Multimodal Intelligence (Completed · Synthetic Sandbox)

- Multi-seed scientific validation of Collective Research Engine across N=100, 1,000, and 10,000 learners (117 simulated cohorts, FPR 3.7%, large-effect power 100%, confounding detection 97.22%, 0% confounded recommendations).
- Built portable zero-dependency Python offline training pipeline (`training/train_slm_v050.py`) producing checksum-verified `slm-statistical-prototype-0.5.0`, Vault 3 `ExperimentalModelRecord` registry (blocking synthetic deployment), 7-constraint TypeScript inference wrapper with bootstrap uncertainty abstention, and honest 4-way benchmark (including deterministic-wins OOD failure cases).
- Ran bounded high-resolution/tiled multimodal evaluation and untouched 14-case contextual safety generalisation ($0.037652 spend; cumulative $0.178225 / $2.00 cap), built accessible blinded educator review export, expanded `/admin/research`, and drafted `PHASE_6_IMPLEMENTATION_PLAN.md`.

## Phase 6A — Production Infrastructure, Privacy Architecture & Technical Remediation (Completed · Synthetic Sandbox)

- Integrated founder-approved NZ initial pilot scope (ages 8–13 / ~Years 4–9, sub-bands 8–9, 10–11, 12–13, **Mathematics AND English** with rubric-based English evaluation, guardian-managed invitation-only onboarding, unrestricted long-term expansion).
- Remediated Phase 5B math vision fixtures (`MM6A-03/06/08`, 1.00 recall across low/high/tiled, 0 truncations) and layered prompt-extraction defence (15/15 untouched Maths/English 8–13 safety suite, 0 missed, 0/6 benign false positives; $0.063298 spend).
- Implemented provider-independent managed identity adapter, 14-step fail-closed guardian consent workflow, physical three-vault topology & inter-vault contracts, AES-256-GCM private object storage adapter, fail-closed malware/quarantine pipeline, self-service data export & verified deletion, operational kill switches, cost model, founder decision pack, and amended Phase 6B product experience plan.

## Phase 6B — Personal Tutor Experience, Brand Identity, Voice Intelligence & Interactive Learning (Completed · Synthetic Sandbox)

- Built "Intelligent playfulness" modular design system (provisional palette, 3 free SIL OFL type voices, 3 lowercase wordmarks, original conceptual still-life SVG placeholders, expandable subject identities, built-in `A+ Text` and `Reduced Motion` controls).
- Built private ADMIN-only Founder Design Review & Six-Journey Sandbox (`/founder-demo`) comparing 3 homepage explorations (Editorial, Graphic, Conceptual), Approach A vs Approach B tutor identities, and all 6 reproducible fictional NZ Years 4–9 (ages 8–13) Maths & English journeys across Student, Guardian, and Administrator perspectives.
- Implemented versioned `tutor-personality-v1.0.0`, modular `DeterministicSyntheticVoiceAdapter` with mandatory pre-playback input/output safety screening and live-voice hard lock, schema-validated `Educational Visual Tool Registry` (14 Maths + 8 English types), Interactive Maths & English Studios, 4-step Camera Capture Guide on `/resources`, 6-stage non-competitive `/progress`, privacy-bounded `/guardian`, and 8-entry `Experimental Pedagogy Research Register` ($0.00 Phase 6B API spend).

## Phase 6C — Founder Brand Lock, External Reviews & Approved Cloud Provisioning (Planned · Awaiting Approval)

- Finalise founder-approved brand direction & original photography, complete independent NZ Privacy Act legal, PIA, specialist child-safeguarding, WCAG AA accessibility, and NZ Maths & English educator reviews, and provision founder-approved cloud infrastructure before any supervised pilot (`PHASE_6C_IMPLEMENTATION_PLAN.md`).
