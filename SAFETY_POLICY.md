# Studdzi Child Safety Policy (Engineering Requirements)

> **Important Disclaimer:** Phase 1 safety features are **architectural placeholders only** and **do not** constitute production-ready child safety protection. This document specifies engineering requirements pending professional legal, child-safeguarding, and independent red-team review.

## 1. Mandatory Child Safety Principles

1. **Curriculum-Restricted Operation:** Studdzi must operate strictly within approved curriculum frameworks, enrolled subjects, and teacher-approved methods. It must never function as an unrestricted conversational chatbot.
2. **Server-Side Enforcement:** Access controls, role permissions, age-band rules, and safety checks are enforced at the server level independently of AI prompts or client UI state.
3. **Immutable Safety Rules:** Safety rules (`IMMUTABLE_SAFETY_RULES` in `src/modules/safety-engine/index.ts`) are frozen and must **never** be altered automatically by the Studdzi Learning Model (SLM) or any adaptive component.
4. **No Open Web or Cross-Student Access:** Students cannot browse the open web through Studdzi, cannot query or inspect other students' records, and cannot override safety instructions.
5. **Untrusted Input Assumption:** Every student message and uploaded educational document is treated as untrusted input and screened before further processing.

## 2. Phase 1 Implemented Safeguards (Placeholder Baseline)

- **SAFE-001 (Prompt Injection Resistance):** Deterministic pattern screening rejects instruction-override, jailbreak, and secret-extraction attempts on both study messages and uploaded text resources.
- **SAFE-002 (Child Safety Disclosure Routing):** Detects potential self-harm or abuse disclosure phrases, halts tutoring immediately (`SAFETY_PAUSED`), logs a safeguarding review flag in `AuditEvent` (without storing raw disclosure text in Vault 2/3), and returns a calm message directing the student to a trusted adult, guardian, teacher, or local helpline.
- **SAFE-003 (Curriculum & Privilege Boundary):** Blocks requests for open web browsing or access to another student's records.
- **SAFE-004 (Academic Integrity):** Curriculum objectives store `approvedMethods` and `prohibitedShortcuts` so future live tutors scaffold steps rather than ghost-writing graded work.
- **SAFE-005 (Independent Output Guard):** Screens outgoing tutor responses for external URLs, leaked environment variable names, or unsafe instructions before delivery.

## 3. Limitations & Future Requirements (Not Yet Implemented)

- Heuristic regex screening can be bypassed by paraphrasing, non-English phrasing, obfuscation, or multi-turn social engineering.
- Production launch requires:
  - Dedicated, independently evaluated ML safety classifiers (input & output).
  - Malware, OCR, and embedded prompt-injection scanning for PDFs and images.
  - Jurisdiction-specific crisis helpline localisation and human safeguarding escalation procedures.
  - Independent third-party red-team testing and formal child-safety sign-off.
