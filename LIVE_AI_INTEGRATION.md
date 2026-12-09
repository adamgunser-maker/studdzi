# Studdzi Controlled Live AI Integration (Phase 3B)

## 1. Connectivity Verification (2026-12-10)

Verified against the dedicated OpenAI project `Studdzi` using the server-side Replit Secret `OPENAI_API_KEY` (value never displayed, logged, or committed):

- **Model Listing (`GET /v1/models`):** HTTP 200 after `api.model.read` scope was added; 100 models returned.
- **Moderations API (`POST /v1/moderations`):** HTTP 200 using `omni-moderation-latest`.
- **Responses API (`POST /v1/responses`):** HTTP 200 with strict JSON Schema output, `store: false` confirmed in response payload, and `tools: []` (`tool_choice: "none"`) confirmed (external web browsing, file search, and code execution disabled).
- **Zero Data Retention Disclaimer:** Sending `store: false` does **not** establish contractual Zero Data Retention (ZDR). Enterprise ZDR and under-18 DPA approval remain mandatory prerequisites before real student use.

## 2. Default-Off Activation Gate (`src/lib/ai/provider-gate.ts`)

- Live AI is **disabled by default**. Presence of `OPENAI_API_KEY` alone never activates live AI.
- Live requests require `STUDDZI_LIVE_EVAL_ENABLED=true`, `STUDDZI_LIVE_AI_ADMIN_APPROVED=true`, persistent DB `AiEvaluationGateControl.emergencyKillSwitch === false`, and an allowlisted synthetic fixture ID (`APPROVED_SYNTHETIC_EVAL_FIXTURES`).
- Ordinary student routes remain on `deterministic-mock-v2` and never expose unrestricted live AI access.
- Provider errors fail closed with an explicit error and never silently substitute mock text as a live result.
