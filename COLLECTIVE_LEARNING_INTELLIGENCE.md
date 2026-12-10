# Studdzi Collective Learning Intelligence Architecture (Phase 5A)

## 1. Three-Vault Research Separation
- **Vault 1 — Private Student Intelligence:** Private student learning histories, uploaded materials, feedback, teacher instructions, and consent records protected by RBAC and PostgreSQL RLS (`studdzi_vault1_runtime`).
- **Vault 2 — Collective Research:** Approved, minimised research signals and aggregate results (`MinimisedResearchOutcome`). **Production Vault 2 ingestion is hard-disabled (`PRODUCTION_VAULT2_INGESTION_ENABLED = false`; 0 rows).** Synthetic research runs operate strictly inside the isolated development sandbox with `isSynthetic: true` provenance checks.
- **Vault 3 — Studdzi Proprietary Intelligence:** Versioned `TeachingStrategy` library, `ResearchProtocolRecord`, `EducationalKnowledgeFinding`, and `slm-adaptive-deterministic-0.4.0` (`studdzi_vault3_ip`). Receives zero Vault 1 PII or raw conversations.

## 2. Logical Isolation Today vs Physical Separation Tomorrow
- **Current (Phase 5A):** Logical isolation within a single PostgreSQL instance enforced via `NOBYPASSRLS` roles (`studdzi_vault1_runtime`, `studdzi_vault2_research`, `studdzi_vault3_ip`, `studdzi_audit_writer`, `studdzi_auth_reader`), RLS policies, and column-level grants.
- **Future Production Requirement:** Physically separate database instances, network-isolated VPCs, independent encryption keys, and one-way audited ETL pipelines before any real-student Vault 2 research ingestion.
