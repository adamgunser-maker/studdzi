# Studdzi Phase 6 Production & Supervised Pilot Implementation Plan (Awaiting Approval)

> **Status:** Planning document only. No paid infrastructure has been purchased and no legal compliance or production readiness is claimed.

## 1. Recommended Implementation Sequence & External Dependencies
1. **Identity & Verified Guardian Consent (Weeks 1–3):** Managed OIDC/SAML identity provider (Auth0 / Clerk / Entra ID; est. ~$25–$100/mo pilot), age-gating, and verifiable parental/guardian identity & consent workflow (e.g. Stripe Identity / government ID or school-mediated verification).
2. **Physical Three-Vault Separation & Encrypted Storage (Weeks 2–4):** Physically separate PostgreSQL instances for Vault 1 (PII), Vault 2 (Research, initially disabled), and Vault 3 (IP) with independent KMS keys (est. ~$120–$300/mo), private encrypted S3/GCS bucket with presigned uploads and ClamAV/managed malware scanning (est. ~$30–$80/mo).
3. **Data Export, Deletion & Incident Response (Weeks 4–5):** Self-service guardian data export/deletion workflows, automated retention expiry, breach notification runbooks, and external SIEM audit log forwarding.
4. **External Legal, Privacy, Safeguarding & Educator Sign-Off (Weeks 4–8, Parallel):** Specialist child-safeguarding review, independent Privacy Impact Assessment (PIA), contractual AI vendor under-18 DPA + Zero-Data-Retention (ZDR) agreement, and blinded human educator review of the staged Phase 4B packets.
5. **Product UX for Supervised Pilot (Weeks 6–9):** Voice-first and text tutoring parity, accessible mathematical notation/graphing tools (MathJax/KaTeX + screen-reader semantics), and streamlined student & guardian dashboards.

## 2. Decisions Requiring Founder Approval
- Target pilot jurisdiction(s) (NZ Privacy Act 2020 / AU / UK AADC / US COPPA-FERPA) and school vs direct-to-family onboarding model.
- Selection of managed identity provider, cloud region, and AI vendor ZDR/under-18 commercial contract.
- Budget approval for external legal counsel, specialist safeguarding auditor, and independent educator reviewers.
