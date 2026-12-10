# Studdzi Proprietary Learning Model (SLM) Roadmap (Vault 3)

## 1. Clear IP Ownership & Asset Separation

| Layer | Ownership & Vault | Status in Phase 3B |
| --- | --- | --- |
| Application & Teaching Intelligence code (`src/modules/slm/`, `src/modules/teaching-intelligence/`) | **Company-owned IP (Vault 3)** | Operational deterministic adaptive decision engine (`slm-adaptive-deterministic-0.4.0`, verified `4/4` vs `0/4` fixed and `1/4` non-adaptive in Phase 4B; zero trained neural weights) |
| Evaluation datasets & benchmark methodology (`src/modules/evaluation/`) | **Company-owned IP (Vault 3)** | Strictly separated from any future training datasets |
| Future company-trained SLM weights | **Company-owned IP (Vault 3)** | Not yet trained (zero ML training in Phase 3B) |
| Open-source dependencies (`next`, `prisma`, `pg`, `unpdf`, `pdf-lib`, `zod`) | **Permissive OSS licences (MIT/Apache-2.0/BSD/ISC)** | Audited in `THIRD_PARTY_LICENSES.md` |
| External foundational conversational AI (`OpenAI Responses API`) | **Interchangeable third-party vendor** | Isolated behind `MultiCapabilityAiProvider`; never holds SLM logic or Vault 1 PII |

## 2. Reproducible Audit Trail & Training Restrictions

- Vault 1 records individual learning context, selected strategy + version, rationale, teacher-method constraints, independent vs assisted performance, and misconception tags using synthetic data only.
- External AI-generated judgements are **never** treated as verified learning outcomes or used as SLM training data without verified contractual rights.
- Vault 2 (`MinimisedResearchOutcome`) remains empty (0 rows) and research ingestion remains hard-disabled until formal privacy engineering, k-anonymity, and legal approvals are completed.
