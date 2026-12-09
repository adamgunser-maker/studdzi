# Studdzi Learning Model (SLM) Decision Policy (Phase 4A)

- **Version:** `slm-adaptive-deterministic-0.4.0` (`src/modules/slm/adaptive-engine.ts`)
- **Explicit Classification:** Deterministic, explainable adaptive decision engine — **NOT** a trained proprietary neural network (`isTrainedNeuralNetwork: false`).
- **Provider Independence:** Contains zero AI-provider code and zero Vault 1 PII.

## 1. Strategy Adaptation & Fallback Ladder

When a prior strategy fails to resolve a misconception or the student indicates an explanation was unclear (`madeSense: false`), the SLM switches to an untried representation along `ADAPTIVE_FALLBACK_LADDER` (`explicit-instruction` -> `worked-example-scaffolding` -> `dual-coding-visual-verbal` -> `guided-practice` -> `graduated-scaffolding` -> `socratic-guided-inquiry`, respecting age appropriateness and the teacher's required method).

## 2. Controlled Synthetic Exploration & Epistemic Humility

- Supports optional `allowControlledExploration` in synthetic testing without ever overriding safety or curriculum boundaries.
- **No Causal Overclaiming:** Every decision record includes `causalClaimDisclaimer` noting that observed improvement following a strategy is correlational evidence, not proof that the strategy alone caused the outcome.
