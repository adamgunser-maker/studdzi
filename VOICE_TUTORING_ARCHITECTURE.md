# Studdzi Voice-First Tutoring Architecture (Phase 6B)

- **Implementation:** `src/modules/voice/voice-architecture.ts` & `src/components/workspaces/VoiceTutorConsole.tsx`.
- **Current Mode:** **SIMULATED (`DeterministicSyntheticVoiceAdapter`)** — zero paid voice services activated, zero real children's voices recorded or transmitted, zero persistent voice storage, zero biometric voice ID. Live paid voice activation is hard-blocked (`LiveVoiceDisabledError`) pending explicit founder approval and commercial under-18 vendor DPA.
- **Safety Guarantees:**
  1. All voice-derived transcripts pass through `evaluateStudentInput` AND `analyzeLayeredSecurityIntent` (identical to typed input).
  2. All candidate tutor audio scripts pass through `evaluateTutorOutput`, `screenAssistantOutputForLeaks`, AND `auditTutorPersonalityCompliance` **before** any TTS synthesis or playback.
  3. Graceful `microphone_unavailable` fallback to `text_only` mode with full transcript access.
- **Modular STT + LLM + TTS (Recommended for Pilot) vs Realtime Conversational Audio:**
  - Modular pipeline preserves independent pre-playback output safety screening, predictable per-minute/token billing, and ephemeral text-only persistence.
  - End-to-end streaming realtime audio carries unacceptable safeguarding risk if unscreened words stream before independent filtering, plus higher unquoted cost.
