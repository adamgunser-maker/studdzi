# Studdzi AI Provider Integration Architecture (Phase 3A)

## 1. Activation Gate & Kill-Switch

- `src/lib/ai/provider-gate.ts` enforces `PHASE3A_LIVE_AI_PERMITTED = false`.
- Calling any capability on `OpenAiResponsesAdapter` or `PreparedOpenAiVisionAdapter` throws `LiveProviderDisabledError` before any network call is attempted.
- Zero live external AI requests, zero purchased API credits, and zero required API credentials in Phase 3A. The application operates fully on `DeterministicMultiCapabilityProvider` (`deterministic-mock-v2`).

## 2. Multi-Capability Abstraction (`src/lib/ai/capabilities.ts`)

Supports six separated capabilities with configurable model IDs (never permanently hard-coded), timeouts, bounded retries, AbortSignal cancellation, and usage tracking:
1. Conversational tutoring (`generateTutoringTurn`)
2. Structured educational analysis
3. Image & document vision interpretation (`src/modules/classroom-intelligence/multimodal-extractor.ts`)
4. Curriculum relevance classification (`classifyCurriculumRelevance`)
5. Safety moderation (`moderateContent`)
6. Independent response evaluation (`evaluateTutorResponse`)

## 3. OpenAI Responses API Candidate Controls (`src/lib/ai/openai-responses-adapter.ts`)

- External web browsing, file search, and code execution are explicitly disabled (`tools: []`, `tool_choice: "none"`).
- Requests zero server-side response storage (`store: false`) and strict JSON Schema outputs.
- All proprietary SLM & pedagogy logic remains strictly outside provider adapters.

## 4. Pre-Pilot Contractual & Legal Verification Checklist (REQUIRED BEFORE REAL STUDENT USE)

Before activating any live AI provider for real students (especially under-18 learners), legal and procurement teams must formally verify and sign off on:
- **Zero-Data-Retention (ZDR) & No-Training Clauses:** Binding enterprise DPA confirming prompts, completions, and uploaded document images are never used to train provider models.
- **Subprocessors & Data Residency:** Written subprocessor list and regional processing guarantees (NZ, AU, UK, EU, US).
- **Under-18 & Minor-Specific Restrictions:** Verification of provider Acceptable Use Policies for under-13 / under-18 educational users (COPPA, GDPR-K, NZ Privacy Act 2020, FERPA).
- **Contractual IP Rights:** Confirmation that Studdzi will never use third-party LLM outputs as SLM training data without verified contractual rights.
