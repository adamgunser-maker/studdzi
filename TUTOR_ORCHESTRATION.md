# Studdzi Tutor Orchestration (Phase 3A)

## 1. Status Overview

| Capability | Phase 3A Status |
| --- | --- |
| Stateful tutoring session engine (`src/modules/tutor/session-engine.ts`) | **Implemented (Deterministic Mock Mode)** |
| Curriculum-bound scope binding & invalidated-scope suspension | **Implemented** |
| 9-stage independent child-safety pipeline | **Implemented (Deterministic / Mock Classifiers — NOT production child safety)** |
| OpenAI Responses API candidate adapter | **Prepared but Inactive (Server-Enforced Kill-Switch)** |
| Live synthetic AI testing | **Not yet run (Phase 3B)** |
| Supervised real-student pilot | **Blocked pending legal, safeguarding, security & clinical educator sign-off** |

## 2. Session Lifecycle

1. **Start & Scope Binding:** Every session resolves the authorised `STUDENT` account inside transaction-scoped `studdzi_vault1_runtime` (with PostgreSQL RLS) and binds to the active `CurriculumScopeVersion`. If the scope is `INVALIDATED` or its source resource was deleted, the session is suspended (`SAFETY_PAUSED`).
2. **Strategy Selection (Vault 3 SLM):** `selectPhase3aTeachingStrategy` selects a versioned strategy from the 13-strategy Pedagogy Library using mastery, misconceptions, hints, assessment proximity, and non-diagnostic preferences. The conversational provider executes the selected strategy rather than overriding it.
3. **9-Stage Safety Pipeline:** Runs account/permission validation, input screening, safeguarding detection, curriculum relevance checking, restricted context assembly (untrusted data isolated from privileged rules), controlled generation (no unvalidated streaming), independent output screening, compliance evaluation, and release or safe fallback.
4. **Healthy Pacing:** Defaults to short sessions (15 min suggested for Primary), allows students to pause or stop at any time, and avoids manipulative engagement loops.
