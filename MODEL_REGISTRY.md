# Studdzi Vault 3 Experimental Model Registry (`MODEL_REGISTRY.md`)

Implemented in `prisma/schema.prisma` (`ExperimentalModelRecord`, migration `20261214010000_phase5b_experimental_model_registry`) and `src/modules/slm/model-registry.ts`.

- **Vault 3 Role Isolation:** Granted strictly to `studdzi_vault3_ip`. Verified by live PostgreSQL integration tests that `studdzi_vault1_runtime`, `studdzi_vault2_research`, and `studdzi_auth_reader` receive `permission denied`.
- **Registered Prototype:** `slm-statistical-prototype-0.5.0` (`models/slm-statistical-prototype-0.5.0/model-artifact.json`, SHA-256 `c51ad6608eb8dd669abc96a0a5db3bed01d36b2b4dafe74dec5e03f04ca93db3`, eligibility `SYNTHETIC_EXPERIMENTAL_ONLY`).
- **Hard Governance Protection:** `assertModelEligibilityTransitionAllowed` blocks any `isTrainedExclusivelySynthetic: true` model from transitioning to `APPROVED_FOR_CONTROLLED_PILOT` (`SYNTHETIC_MODEL_DEPLOYMENT_BLOCKED`).
