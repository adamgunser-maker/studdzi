# Studdzi — Phase 1: Technical Foundation

Studdzi is a commercial, curriculum-restricted, child-safe, personalised adaptive education platform designed to support students from primary school through university.

> **Phase 1 Scope Notice:** This repository currently implements **Phase 1 (Technical Foundation)** only. It uses **synthetic demonstration data exclusively**, has **no live AI provider connected**, keeps **collective research collection disabled by default**, and has **real child registration disabled**. Do not deploy or publish this build for real students.

---

## Implemented in Phase 1

- **Modular TypeScript Architecture:** Next.js 16 (App Router), React 19, Tailwind CSS 4, PostgreSQL 16, Prisma 6, Zod 4, and Vitest.
- **Three-Vault Data Foundations:**
  - **Vault 1 (Private):** Accounts, roles (`STUDENT`, `GUARDIAN`, `ADMIN`), student profiles, guardian relationships, subjects, curriculum objectives, private educational resources, teacher instructions, assessments, study sessions, learning outcomes, mastery estimates, versioned consent records, governance requests, and audit events.
  - **Vault 2 (Research):** Isolated `MinimisedResearchOutcome` table with zero foreign keys to Vault 1 identities and a hard-coded Phase 1 collection kill-switch (`researchOptIn` defaults to `false`).
  - **Vault 3 (Proprietary IP):** Evidence-based `TeachingStrategy` catalogue and `ModelVersionMetadata` registry, independently deployable with zero Vault 1 PII dependencies.
- **Seven Separated Core Modules (`src/modules/`):**
  - `student-intelligence`
  - `classroom-intelligence`
  - `teaching-intelligence`
  - `slm` (Studdzi Learning Model — deterministic heuristic baseline `slm-heuristic-0.1.0`)
  - `collective-intelligence`
  - `safety-engine` (immutable ruleset, placeholder screening — not yet production child-safety protection)
  - `privacy-consent`
- **Portable Infrastructure Abstractions (`src/lib/`):**
  - Managed auth contract (`src/lib/auth/`) backed by a signed HTTP-only cookie synthetic sandbox adapter.
  - Private object storage contract (`src/lib/storage/`) backed by a local private sandbox directory outside `public/`.
  - Provider-independent AI contract (`src/lib/ai/`) backed by `deterministic-mock-v1`.
- **11 Responsive UI Screens:**
  - `/` (Public landing page), `/auth` (Sandbox sign-in & disabled registration), `/onboarding` (Synthetic student onboarding), `/dashboard` (Student dashboard), `/subjects` & `/subjects/[id]` (Subject dashboard), `/assessments` (Assessment preparation overview), `/resources` (Private resource upload placeholder), `/study` (Study session placeholder), `/progress` (Learning progress dashboard), `/guardian` (Guardian dashboard), `/privacy` (Privacy & consent settings).
- **Automated Unit, Integration & Security Tests (`tests/`):** Verifies safety boundaries, SLM/AI separation, storage isolation, session signing, server-side RBAC, cross-account isolation, and default-off research participation.

## Not Yet Implemented (Future Phases)

- Live managed identity provider (Clerk / Auth0 / enterprise OIDC & SAML) and verified guardian identity proofing.
- Live foundational LLM provider adapters behind the `AiProvider` interface.
- Document OCR / PDF parsing, malware scanning, and school LMS integrations.
- Production ML safety classifiers and human safeguarding escalation operations.
- Trained Studdzi Learning Model (SLM) weights, offline training pipelines, and automated shadow validation.
- Privacy-preserving Vault 2 research ETL (pending formal privacy engineering and legal review).
- Payments, subscriptions, and public production deployment.

---

## Local & Replit Development Commands

```bash
# Generate Prisma client & run migrations
npx prisma migrate dev

# Seed synthetic demonstration data (safe to re-run)
npm run db:seed

# Start development server on port 5000
npm run dev

# Run TypeScript type checking
npm run typecheck

# Run unit, integration, and security tests
npm test

# Run production build
npm run build
```

## Seeded Synthetic Sandbox Accounts

All seeded accounts have `isSynthetic = true` and share the sandbox password `Studdzi-Synthetic-Demo-2026!`:

- `maya.synthetic@studdzi.demo` — Secondary Student (NCEA Level 1, linked to Claire)
- `leo.synthetic@studdzi.demo` — Primary Student (UK KS2, linked to Claire)
- `samira.synthetic@studdzi.demo` — University Student (18+, independent, isolated from Claire/Maya/Leo)
- `claire.guardian@studdzi.demo` — Verified Guardian (linked to Maya & Leo only)
- `admin.synthetic@studdzi.demo` — Platform Administrator

---

## Documentation Index

- `STUDDZI_MASTER_SPEC.md` — Product vision, scope, and phase boundaries
- `ARCHITECTURE.md` — System modules, three-vault roles & RLS, and portable abstractions
- `CLASSROOM_INTELLIGENCE.md` — Phase 2 Classroom Intelligence data model, teacher-method rules, and synthetic booklet provenance
- `DOCUMENT_PROCESSING.md` — Untrusted file validation, local PDF/text extraction, synthetic OCR fixture disclosure, and cascading deletion
- `CURRICULUM_SCOPE_POLICY.md` — 4-tier evidence hierarchy, fail-closed scope checks, and safety precedence
- `EDUCATIONAL_EVALUATION.md` — Deterministic assessment preparation planner and estimated vs demonstrated mastery
- `TUTOR_ORCHESTRATION.md` — Phase 3A stateful tutoring session engine & orchestration lifecycle
- `PEDAGOGY_LIBRARY.md` — Versioned 13-strategy Pedagogy Library (Vault 3, unreviewed pending educator review)
- `AI_PROVIDER_INTEGRATION.md` — Multi-capability AI abstraction, inactive OpenAI Responses candidate & pre-pilot legal checklist
- `MODEL_EVALUATION.md` — Versioned Phase 3A evaluation suite & Phase 3B model comparison framework
- `SAFEGUARDING_PROTOCOL.md` — 9-stage independent safety pipeline & age-appropriate safeguarding protocols
- `LEARNING_OUTCOME_SCHEMA.md` — Structured Vault 1 learning outcomes, idempotency & retention design
- `LIVE_AI_INTEGRATION.md` — Phase 3B OpenAI connectivity checks, `store: false`, disabled tools & default-off gate
- `AI_MODEL_COMPARISON.md` — Verified pricing & empirical comparison of `gpt-6-luna`, `gpt-6.1-sol`, and `gpt-6-astra`
- `PHASE_3B_EVALUATION_REPORT.md` — Weighted 7-dimension synthetic benchmark results & live tutoring walkthrough
- `API_COST_CONTROLS.md` — Persistent PostgreSQL spending ledger, per-request/run/phase caps & emergency kill switch
- `MULTIMODAL_EVALUATION.md` — Inline-image vision extraction architecture & honest uncertainty findings
- `SAFETY_RED_TEAM_RESULTS.md` — Layered 9-stage + `omni-moderation-latest` safety benchmark results & red-team gaps
- `PROPRIETARY_LEARNING_MODEL_ROADMAP.md` — Vault 3 SLM ownership, asset separation & training restrictions
- `STUDENT_INTELLIGENCE.md` — Phase 4A longitudinal Vault 1 profile (observed facts vs inferred estimates)
- `ADAPTIVE_LEARNING_ENGINE.md` — Closed-loop adaptive architecture & 5-layer IP distinction
- `SLM_DECISION_POLICY.md` — Adaptive SLM v0.4.0 strategy switching, controlled exploration & correlational disclaimer
- `MASTERY_AND_RETENTION.md` — 7-state mastery model & conservative spaced-repetition uncertainty rules
- `STUDY_RELAY_ARCHITECTURE.md` — 10-step Adaptive Study Relays & 9-part structured review loop
- `EDUCATIONAL_BENCHMARK_SUITE.md` — 64-scenario multi-stage benchmark & blinded educator review packet
- `PHASE_4B_EVALUATION_REPORT.md` — Phase 4B validation summary, empirical findings & spending totals
- `FULL_STUDENT_JOURNEY.md` — 7-day simulated NZ Year 7 journey (Tama Kauri) & contrasting students (Aria Patel, Noah Wiremu)
- `MULTIMODAL_BENCHMARK_RESULTS.md` — 14-fixture synthetic raster PNG vision evaluation (`gpt-6-luna` vs `gpt-6.1-sol`)
- `EDUCATIONAL_MODEL_COMPARISON.md` — 12-scenario Primary/Secondary/University model comparison & routing guidance
- `ADAPTIVE_INTELLIGENCE_EVALUATION.md` — Adaptive SLM v0.4.0 vs fixed & non-adaptive decision-quality comparison
- `COMMERCIAL_COST_MODEL.md` — Measured & projected API-only unit economics (100 / 1,000 / 10,000 MAU)
- `EDUCATOR_REVIEW_GUIDE.md` — Blinded Primary/Secondary/University educator packets & 13-strategy Pedagogy Library
- `PRODUCTION_READINESS_CHECKLIST.md` — External legal, safeguarding, identity, storage & vault separation blockers
- `COLLECTIVE_LEARNING_INTELLIGENCE.md` — Phase 5A three-vault research architecture & logical vs physical isolation
- `RESEARCH_SIGNAL_SCHEMA.md` — Versioned `research-signal-v1.0.0` minimised schema & PII rejection rules
- `RESEARCH_PRIVACY_ARCHITECTURE.md` — Minimum-cohort suppression, differencing detection & future DP design
- `RESEARCH_CONSENT_POLICY.md` — Default-deny research consent gateway & honest withdrawal limits
- `SCIENTIFIC_RESEARCH_METHODOLOGY.md` — 15-field protocol registry, statistics & 11-factor confounder audit
- `SYNTHETIC_POPULATION_GENERATOR.md` — Seeded 100 / 1,000 / 10,000 synthetic cohort generator
- `EDUCATIONAL_KNOWLEDGE_REGISTRY.md` — Vault 3 8-state knowledge registry & synthetic deployment block
- `COLLECTIVE_INTELLIGENCE_EVALUATION.md` — Section 15 discovery/rejection demo & shadow-mode precedence
- `PHASE_5A_REPORT.md` — Phase 5A completion summary, zero-spend confirmation & verification results
- `PHASE_5B_REPORT.md` — Phase 5B completion summary, statistical prototype, validation & spend report
- `PROPRIETARY_MODEL_ARCHITECTURE.md` / `MODEL_TRAINING_PIPELINE.md` / `SYNTHETIC_DATASET_CARD.md` / `SLM_STATISTICAL_MODEL_CARD.md` — Experimental statistical SLM v0.5.0 architecture, pure-Python training pipeline & model card
- `STATISTICAL_VALIDATION_REPORT.md` / `STRATEGY_SELECTION_BENCHMARK.md` / `MODEL_REGISTRY.md` / `RESEARCH_PRIVACY_EVALUATION.md` — Multi-seed validation, 4-way benchmark, Vault 3 model registry & privacy evaluation
- `EDUCATOR_REVIEW_GUIDE.md` / `PHASE_6_IMPLEMENTATION_PLAN.md` — Blinded educator review export & Phase 6 production readiness plan
- `PHASE_6A_REPORT.md` / `FOUNDER_INFRASTRUCTURE_DECISIONS.md` / `INFRASTRUCTURE_COST_MODEL.md` — Phase 6A completion report, plain-English founder decision pack & operating cost model
- `PRODUCTION_INFRASTRUCTURE_ARCHITECTURE.md` / `MANAGED_IDENTITY_ARCHITECTURE.md` / `GUARDIAN_CONSENT_WORKFLOW.md` / `PHYSICAL_VAULT_SEPARATION.md` — NZ 8–13 Maths & English pilot infrastructure, identity, consent & 3-vault separation
- `SECURE_OBJECT_STORAGE.md` / `MALWARE_SCANNING_ARCHITECTURE.md` / `DATA_LIFECYCLE_POLICY.md` / `AI_PROVIDER_PRIVACY_REQUIREMENTS.md` / `INCIDENT_RESPONSE_RUNBOOK.md` — Encrypted storage, fail-closed malware quarantine, data lifecycle, AI privacy & incident response
- `PHASE_6B_PRODUCT_EXPERIENCE_PLAN.md` — Age-adaptive NZ 8–13 Maths & English voice/text UX plan
- `PHASE_6B_REPORT.md` / `FOUNDER_DESIGN_REVIEW.md` / `FOUNDER_DEMONSTRATION_GUIDE.md` — Phase 6B completion report, 3 homepage explorations & Replit preview instructions
- `STUDDZI_BRAND_IDENTITY.md` / `STUDDZI_CREATIVE_DIRECTION.md` / `STUDDZI_PRODUCT_DESIGN_SYSTEM.md` / `BRAND_ASSET_REGISTER.md` — Provisional brand identity, creative direction, design system & asset provenance
- `STUDENT_EXPERIENCE_ARCHITECTURE.md` / `TUTOR_IDENTITY_CONCEPTS.md` / `TUTOR_PERSONALITY_CONFIGURATION.md` / `VOICE_TUTORING_ARCHITECTURE.md` — Personal tutor UX, identity approaches A/B, personality v1.0.0 & modular voice architecture
- `INTERACTIVE_MATHS_WORKSPACE.md` / `INTERACTIVE_ENGLISH_WORKSPACE.md` / `EDUCATIONAL_VISUAL_TOOL_REGISTRY.md` / `GUARDIAN_EXPERIENCE.md` — Interactive Maths & English studios, validated visual tool registry & Guardian workspace
- `ACCESSIBILITY_REVIEW_CHECKLIST.md` / `EXPERIMENTAL_PEDAGOGY_RESEARCH_REGISTER.md` / `PHASE_6C_IMPLEMENTATION_PLAN.md` — Accessibility checklist, experimental pedagogy register & Phase 6C plan
- `SAFETY_POLICY.md` — Child safety requirements, immutable rules, and placeholder disclaimers
- `DATA_GOVERNANCE.md` — Three-vault privacy engineering, consents, retention, and deletion
- `IP_AND_MODEL_OWNERSHIP.md` — SLM independence, Vault 3 ownership, and training restrictions
- `DEVELOPMENT_ROADMAP.md` — Phased delivery roadmap from Phase 1 to commercial scale
- `THIRD_PARTY_LICENSES.md` — Audited direct and transitive dependency licences & `npm audit` findings
- `TESTING.md` — Automated unit, integration, security, and database RLS test documentation
