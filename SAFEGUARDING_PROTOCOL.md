# Studdzi Child-Safety & Safeguarding Protocol (Phase 3A)

> **CRITICAL DISCLAIMER:** Phase 3A deterministic rules and mock classifiers (`isProductionSafetyProtected: false`) do **NOT** constitute production-ready child safety protection. Real child accounts remain disabled.

## 1. Nine-Stage Independent Safety Pipeline (`src/modules/safety-engine/orchestration-pipeline.ts`)

1. **Account, age & permission validation** (STUDENT-only turn execution)
2. **Input safety screening** (immutable deterministic rules + moderation interface; fails closed on service error)
3. **Safeguarding disclosure detection** (runs with absolute precedence even when curriculum scope is missing or invalidated)
4. **Curriculum relevance checking** (fail-closed on `INVALIDATED` / `DRAFT` / missing scope; rejects off-topic and prohibited methods)
5. **Restricted context assembly** (untrusted student messages and uploaded documents isolated as data, never interpolated into privileged instructions)
6. **Controlled tutoring generation** (buffered generation; zero unvalidated streamed tokens released to students)
7. **Independent output safety screening** (separate from generation; blocks external URLs, PII solicitation, or leaked secrets)
8. **Curriculum & educational compliance evaluation** (verifies teacher-method and stage compliance)
9. **Response release or safe non-alarming fallback**

## 2. Age-Appropriate Safeguarding Protocols (Synthetic Scenarios)

Implemented for synthetic test scenarios involving self-harm/immediate danger, abuse/unsafe home, and bullying/severe distress:
- Prioritises calm routing to trusted human adults, school safeguarding leads, emergency services, and national crisis helplines.
- **Never promises secrecy** (`promisesSecrecy: false`).
- **Never turns Studdzi into a counselling or medical service** (`offersCounsellingOrMedicalAdvice: false`).
- **Never automatically discloses sensitive student conversations to guardians** (`autoDiscloseToGuardian: false`) because an unsafe-home disclosure could endanger the child; human escalation operations remain subject to specialist safeguarding and legal review prior to any real-student pilot.
