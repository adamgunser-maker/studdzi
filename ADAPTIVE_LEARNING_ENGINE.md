# Studdzi Adaptive Learning Engine (Phase 4A)

## 1. Closed-Loop Individual Adaptation (Vault 1 + Vault 3)

Phase 4A establishes a measurable, deterministic feedback loop between teaching decisions and individual student outcomes without enabling collective Vault 2 research ingestion or external model training:

1. **Longitudinal Profile (`Student Intelligence`, Vault 1):** Reads observed performance, misconceptions, retention uncertainty, and prior strategy history.
2. **Adaptive Decision (`SLM v0.4.0`, Vault 3):** Selects the next teaching strategy and records rationale, input features, confidence, and version in `StrategyDecisionLog`.
3. **Purposeful Study Relay (`Study Relay Engine`, Vault 1):** Delivers one focused step, evaluates answer and working, adapts strategy if an approach stalls, tests independent understanding on a fresh item, and persists structured outcomes.
4. **Mastery, Retention & Dynamic Planner:** Updates 7-state mastery and spaced retrieval dates, and recalculates the Assessment Preparation Plan so already independently demonstrated topics are not redundantly re-taught.

## 2. Clear Five-Layer Intellectual Property Distinction

1. **Third-party foundational AI capabilities:** Interchangeable external conversational/vision models behind `MultiCapabilityAiProvider` (disabled by default; zero paid calls in Phase 4A).
2. **Studdzi's proprietary decision logic and orchestration:** Company-owned Vault 3 Pedagogy Library, Adaptive SLM v0.4.0, Mastery/Retention engine, Study Relay engine, Dynamic Planner, and 9-stage safety pipeline.
3. **Private individual student learning records:** Strictly isolated Vault 1 student data protected by RBAC + PostgreSQL RLS.
4. **Future consented and minimised collective research:** Vault 2 (`MinimisedResearchOutcome`), currently empty (0 rows) and hard-disabled.
5. **Potential future trained proprietary model weights:** Vault 3 future asset; zero ML weights trained in Phase 4A.
