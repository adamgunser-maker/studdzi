# Studdzi Production Readiness Checklist (Phase 4B)

> **Compliance Notice:** Software controls in this repository do **not** constitute production readiness, legal compliance, or child-safety certification. Every item marked **External / Pending** is a mandatory blocker before real student onboarding or public deployment.

| Requirement | Current Status | External / Professional Sign-Off Needed |
| --- | --- | --- |
| Managed identity provider (Clerk / Auth0 / OIDC / SAML) | **Not integrated** (synthetic cookie sandbox only) | Security architecture review |
| Verified guardian identity & verifiable parental consent | **Not integrated** | Legal / privacy counsel + identity proofing vendor |
| Age-appropriate account creation & under-13/under-16 flows | **Disabled** (0 real accounts) | NZ Privacy Act 2020 / COPPA / UK AADC / GDPR-K counsel |
| Physical three-vault database separation | **Logical single-DB roles + RLS only** | Infrastructure / security engineering |
| Encrypted private cloud object storage (S3/GCS/R2 + KMS) | **Local sandbox directory only** | Cloud security engineering |
| Production malware & active-content scanning on uploads | **Basic MIME/magic-byte check only** | Security engineering + AV vendor |
| Data deletion, retention & consent withdrawal workflows | **Implemented in Vault 1 sandbox** | Privacy counsel verification |
| NZ Privacy Act 2020 & international student privacy compliance | **Architecture prepared; uncertified** | Independent privacy lawyer |
| External AI provider under-18 terms & contractual ZDR/DPA | **Not contracted** (`store: false` header only) | Legal counsel + vendor enterprise agreement |
| Independent child-safeguarding review & escalation protocol | **Deterministic + moderation prototype only** | Specialist child-safeguarding advisor |
| Security incident response runbook & breach notification | **Drafting required** | Security & legal counsel |
| Independent educator approval of Pedagogy Library & rubrics | **Packets staged (`PENDING_HUMAN_EDUCATOR_REVIEW`) — expand to NZ Years 4–9 Maths + English (ages 8–9, 10–11, 12–13)** | Qualified NZ Primary/Intermediate/Junior-Secondary Maths & English educators |
| Formal Privacy Impact Assessment & Differential Privacy for Vault 2 research | **Synthetic sandbox only (Production Vault 2 hard-disabled)** | Independent privacy engineer + legal counsel |
| Ethics & educator review board for real-student educational research protocols | **Not established** (`SYNTHETIC_SANDBOX_ONLY`) | Independent ethics & education review board |
| Independent validation of statistical SLM on consented real-student cohorts | **Synthetic prototype only (`slm-statistical-prototype-0.5.0`, barred from active tutoring)** | Educators + statistician + safeguarding reviewer |
| Managed identity provider (Clerk / alt) & real parental ID verification | **Provider-independent adapters implemented (synthetic); zero paid accounts provisioned** | Founder provider approval + NZ Privacy Act legal counsel |
| Physical 3-vault PostgreSQL separation, private encrypted S3 & production malware scanning | **Adapters & fail-closed quarantine pipeline implemented (synthetic); cloud unprovisioned** | Founder infrastructure approval + independent PIA |
| Brand identity lock, trademark clearance & commissioned original still-life photography | **3 homepage explorations, 3 wordmarks & SVG placeholders staged for Founder Review (`/founder-demo`)** | Founder creative approval + IP/trademark counsel |
| Live conversational voice provider (STT/TTS) under-18 DPA & accessibility audit | **Modular `DeterministicSyntheticVoiceAdapter` only; live paid voice hard-blocked (`LiveVoiceDisabledError`)** | Founder approval + vendor under-18 DPA + independent WCAG specialist |
