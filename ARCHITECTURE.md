# Studdzi System Architecture

## 1. Architectural Principles

- **Modular TypeScript Monolith (Phase 1):** Clear domain boundaries under `src/modules/` and portable infrastructure adapters under `src/lib/` allow core systems—especially Vault 3 SLM—to be extracted into independent services without rewriting business logic.
- **Zero Vendor Lock-In:** Standard PostgreSQL, Prisma ORM, Next.js App Router, Zod, and portable interfaces for auth, object storage, and AI providers ensure Studdzi can deploy on any standard cloud or container infrastructure outside Replit.
- **Server-Enforced Security:** Every Vault 1 read/write passes through `assertCanAccessStudent` or `assertRole` on the server. Client UI state and AI prompts are never trusted as authorization boundaries.

## 2. Technology Stack

| Layer | Technology | Rationale |
| --- | --- | --- |
| Framework | Next.js 16 (App Router, TypeScript) & React 19 | Full-stack SSR/API routing, strong TypeScript support, portable Node runtime |
| Styling | Tailwind CSS 4 | Restrained design tokens, responsive desktop/mobile layout |
| Database & ORM | PostgreSQL 16 + Prisma 6 | Relational integrity, reproducible SQL migrations, strict schema typing |
| Validation | Zod 4 | Runtime boundary validation on all API payloads |
| Testing | Vitest 5 | Fast unit, integration, and security test runner |

*Replit Compatibility Note:* All preferred technologies work natively on Replit. One minor build adjustment was required: Tailwind CSS 4's `@import "tailwindcss"` was scoped to `source("../")` in `src/app/globals.css` so Turbopack does not follow workspace-external symlinks inside `.local/`.

## 3. Core Product Modules (`src/modules/`)

1. **Student Intelligence (`src/modules/student-intelligence/` · Vault 1)**
   - *Implemented:* Authorised profile retrieval, synthetic onboarding persistence, mastery & learning-outcome summaries.
   - *Not yet implemented:* Forgetting-curve decay modelling, cross-topic misconception clustering.
2. **Classroom Intelligence (`src/modules/classroom-intelligence/` · Vault 1)**
   - *Implemented:* Subjects, curriculum objectives, teacher instructions, private resource upload placeholder with untrusted-input screening.
   - *Not yet implemented:* PDF/image OCR ingestion, school LMS sync.
3. **Teaching Intelligence (`src/modules/teaching-intelligence/` · Vault 3)**
   - *Implemented:* Curated evidence-based `TeachingStrategy` catalogue filtered by educational stage.
   - *Not yet implemented:* Dynamic rubric composer and automated evidence scoring.
4. **Studdzi Learning Model (`src/modules/slm/` · Vault 3)**
   - *Implemented:* PII-free `SlmSelectionInput` / `SlmSelectionDecision` contract, deterministic heuristic selector (`slm-heuristic-0.1.0`), EWMA outcome evaluation stub, model lifecycle registry and rollback contract.
   - *Not yet implemented:* Offline ML training, knowledge-tracing weights, shadow evaluation harness.
5. **Collective Intelligence (`src/modules/collective-intelligence/` · Vault 2)**
   - *Implemented:* Isolated `MinimisedResearchOutcome` schema (no Vault 1 FKs), hard-coded Phase 1 collection kill-switch, prohibited-field guard.
   - *Not yet implemented:* Opt-in privacy-preserving aggregation pipeline and k-anonymity verification.
6. **Safety Engine (`src/modules/safety-engine/` · Cross-Cutting)**
   - *Implemented:* Frozen immutable safety rules (`IMMUTABLE_SAFETY_RULES`), prompt-injection screening, child safety disclosure routing stub, curriculum boundary check, output guard, untrusted resource screening.
   - *Not yet implemented:* ML safety classifiers, deep document/malware scanning, live safeguarding operations.
7. **Privacy & Consent Engine (`src/modules/privacy-consent/` · Vault 1/2 Gate)**
   - *Implemented:* Versioned consents, withdrawal, minor guardian-approval enforcement on research opt-in, export/deletion request intake, audit logging.
   - *Not yet implemented:* Automated portability exports, cryptographic erasure jobs.

## 4. Portable Infrastructure Abstractions (`src/lib/`)

- **Authentication (`src/lib/auth/`):** `AuthProvider` interface implemented in Phase 1 by `SyntheticSandboxAuthProvider` (HMAC-SHA256 signed HTTP-only cookies using `SESSION_SECRET`). Ready to swap to Clerk, Auth0, or enterprise OIDC/SAML in Phase 2.
- **Private Object Storage (`src/lib/storage/`):** `PrivateObjectStorage` interface implemented in Phase 1 by `LocalPrivateObjectStorage` (writes to gitignored `.studdzi-private-storage/`, enforces student-scoped key prefixing, MIME allowlist, path-traversal prevention, SHA-256 checksums). Ready to swap to S3/GCS/R2.
- **AI Service (`src/lib/ai/`):** `AiProvider` interface implemented in Phase 1 by `DeterministicMockAiProvider` (`deterministic-mock-v1`). Strictly separated from the SLM so conversational vendors are interchangeable.

## 5. Three-Vault Least-Privilege Database Roles & RLS (Phase 2)

Migration `20261209020500_three_vault_roles_and_rls` provisions three `NOBYPASSRLS` PostgreSQL roles (keeping default table ownership intact) and enables PostgreSQL Row-Level Security on Vault 1 student-scoped tables:

- `studdzi_vault1_runtime` — CRUD on Vault 1 tables (enforced by RLS via `current_setting('app.current_student_profile_id', true)`), read-only `SELECT` on Vault 3 strategies/models, **zero privileges** on Vault 2 (`MinimisedResearchOutcome`).
- `studdzi_vault2_research` — read-only `SELECT` on Vault 2 (`MinimisedResearchOutcome`) only (**zero write privileges** while research ingestion is disabled; **zero privileges** on Vault 1 or Vault 3).
- `studdzi_vault3_ip` — `SELECT, INSERT, UPDATE` on Vault 3 (`TeachingStrategy`, `ModelVersionMetadata`) only (**zero privileges** on Vault 1 PII or Vault 2).

### Infrastructure Limitations & Physical Separation Migration Plan
- **Single-instance limitation:** Replit's built-in PostgreSQL provides one database instance. All three vaults share this PostgreSQL cluster in Phase 2, separated by distinct `NOBYPASSRLS` roles, explicit `GRANT`/`REVOKE`, zero cross-vault foreign keys, and Vault 1 RLS. Physical multi-database separation requires separate PostgreSQL clusters/encryption keys in cloud infrastructure (no paid services purchased in Phase 2).
- **Replit Publish note:** Replit's automatic Publish schema diff does not carry custom PostgreSQL roles or `GRANT` statements to Replit-managed production; external/production deployments must run `prisma migrate deploy` against their managed PostgreSQL clusters.
- **Local storage:** `.studdzi-private-storage/` remains single-node development storage and must be swapped to encrypted S3/GCS/R2 before multi-instance production deployment.
