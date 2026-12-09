# Studdzi Master Specification (Phase 1 Baseline)

> **Engineering Document Notice:** This specification records architectural and product requirements for Studdzi. Privacy, safeguarding, and intellectual property sections are engineering requirements pending professional legal review, not declarations of legal compliance.

## 1. Product Mission

Studdzi is a commercial, curriculum-restricted, child-safe, personalised adaptive education platform spanning primary school, secondary school, and university. Studdzi is **not** a general-purpose chatbot. Every interaction is anchored to approved curriculum objectives, teacher instructions, evidence-based pedagogical strategies, and strict server-side safety and privacy boundaries.

## 2. Core Design Pillars

1. **Curriculum-Bounded Guidance:** Tutoring operates strictly within enrolled subjects, curriculum frameworks, and teacher-approved methods.
2. **Child Safety by Architecture:** Permissions and safety checks execute on the server independently of AI prompts. Safety rules are immutable and cannot be modified by adaptive algorithms.
3. **Three-Vault Privacy & IP Separation:** Identifiable student records (Vault 1), opt-in minimised research records (Vault 2), and proprietary teaching intelligence / SLM artefacts (Vault 3) are architecturally isolated.
4. **Provider Independence & Portability:** No single foundational LLM vendor or hosting platform owns Studdzi's core application logic or adaptive intelligence.
5. **Non-Diagnostic Personalisation:** Studdzi adapts to mastery estimates, misconceptions, and practical user preferences without diagnosing students or assigning fixed learning-style labels.

## 3. Phase 1 Implemented vs Future Scope

| Capability | Phase 1 (Implemented) | Future Phases (Not Yet Implemented) |
| --- | --- | --- |
| Web Platform & UX | 11 responsive screens using warm, adaptable editorial aesthetic | Stage-specific UI themes, rich mathematical/diagram editors, accessibility audit |
| Authentication & Roles | Portable `AuthProvider` contract + synthetic cookie-signed sandbox (`STUDENT`, `GUARDIAN`, `ADMIN`); real registration disabled | Managed IdP (OIDC/SAML/Clerk/Auth0), verified guardian identity proofing, school SSO |
| Database Foundations | PostgreSQL + Prisma schema covering 16+ entities across Vaults 1–3, migrations, synthetic seed | Physical multi-database/cluster separation for Vault 2 & Vault 3, KMS envelope encryption |
| AI & Adaptive Intelligence | `DeterministicMockAiProvider` + PII-free heuristic SLM (`slm-heuristic-0.1.0`) | Live multi-provider LLM adapters, proprietary trained SLM weights, offline validation |
| Safety Engine | Immutable ruleset, regex/heuristic input & output screening, resource quarantine stub | Production ML safety classifiers, OCR/PDF malware scanning, human safeguarding ops |
| Privacy & Consent | Versioned consent ledger, default-off research gate, governance request intake, audit logs | Automated portability archive export, cryptographic erasure workers, legal certification |
| Commercial & Billing | Explicitly excluded in Phase 1 | Subscriptions, school/enterprise licensing, institutional provisioning |

## 4. Non-Negotiable Constraints

- Synthetic student data only during Phase 1.
- No public deployment, live AI providers, payments, or collective research collection in Phase 1.
- Raw student conversations, uploaded schoolwork, personal information, and medical diagnoses are never used as general model-training data.
