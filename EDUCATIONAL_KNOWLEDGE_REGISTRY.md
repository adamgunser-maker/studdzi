# Studdzi Proprietary Educational Knowledge Registry (Vault 3 · Phase 5A)

Implemented in `prisma/schema.prisma` (`EducationalKnowledgeFinding`, `ResearchProtocolRecord`) and `src/modules/collective-intelligence/knowledge-registry.ts` under `studdzi_vault3_ip`.

## 1. Explicit Eight-State Lifecycle
`HYPOTHESIS` -> `EXPLORATORY_FINDING` -> `REQUIRES_REPLICATION` -> `REQUIRES_EDUCATOR_REVIEW` -> `APPROVED_FOR_CONTROLLED_EVALUATION` -> `APPROVED_FOR_DEPLOYMENT` (or `REJECTED` / `RETIRED`).

## 2. Hard Governance Protections
- **Synthetic Deployment Block (`SYNTHETIC_DEPLOYMENT_BLOCKED`):** Any finding with `isSyntheticDataDerived: true` is architecturally barred from transitioning to `APPROVED_FOR_DEPLOYMENT`.
- **Approval Bypass Block (`FINDING_APPROVAL_BYPASS_BLOCKED`):** Direct jumps from `HYPOTHESIS` or `EXPLORATORY_FINDING` to deployment are rejected server-side.
- **Auditability & Rollback:** Every record stores research question, objective, misconception, strategy, context, outcome definition, evidence type, sample size, effect, uncertainty, limitations, protocol version, approval history, curriculum constraints, and rollback metadata.
