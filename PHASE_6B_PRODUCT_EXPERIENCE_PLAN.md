# Phase 6B Product Experience Plan (Amended for NZ Ages 8–13 · Maths & English)

> **Status:** Architectural preparation ONLY (not yet implemented; live voice processing for real children remains strictly disabled).

## 1. Age-Adaptive Experience Across NZ Years 4–9 (Ages 8–13)
- **Ages 8–9 (Years 4–5):** 10–15 min sessions, concrete visual manipulatives (fraction strips, number lines, story/sentence builders), warm simplified language, calm trusted-adult safeguarding cues.
- **Ages 10–11 (Years 6–7):** 15–20 min sessions, Common Denominator Tables, coordinate grids, paragraph structure outlines, reading-comprehension evidence highlighting.
- **Ages 12–13 (Years 8–9):** 20–30 min sessions, non-patronising academic register, algebraic & geometric reasoning, PEEL/SEEL essay drafting, textual inference, collaborative Socratic coaching.
- **Unrestricted Long-Term Expansion:** UI and pedagogy adapters remain stage-agnostic for future Year 10–13 and University learners.

## 2. Subject Parity — Mathematics AND English
- **Mathematics Tools:** Interactive KaTeX/MathJax notation, interactive graphs & coordinate grids, visual step-by-step worked examples, student-drawn mathematical working canvas, teacher-method preservation.
- **English Tools (`src/modules/english-intelligence/rubric-evaluator.ts`):** Reading comprehension with text-evidence highlighting, spelling & vocabulary builder, grammar & punctuation workshop, creative writing & written expression drafting studio, text interpretation, sentence/paragraph structure planner, and transparent **rubric-based feedback** supporting multiple valid answers and teacher marking criteria.

## 3. Voice-First & Text Parity Architecture (Provider-Independent)
- **Capabilities:** Full text/voice parity, interruptible turn-taking (barge-in), age-appropriate tutor personalities, optional calm non-distracting avatar, accessibility (captions, dyslexia-friendly typography, keyboard/screen-reader support), student feedback chips, adaptive session reviews, guardian progress summaries, and cross-session continuity.
- **Voice Provider Evaluation (Unprovisioned):**
  - *Option A — Realtime Speech-to-Speech (e.g. OpenAI Realtime API):* Lowest latency (~300–500ms) & natural barge-in, higher per-minute cost; requires ZDR & under-18 voice DPA.
  - *Option B — Modular STT + LLM + TTS (e.g. Deepgram/Azure AU Speech + Studdzi LLM + ElevenLabs/Azure TTS):* Stronger deterministic safety screening on text transcript BEFORE TTS output, lower cost, slightly higher latency (~700–1100ms). **Recommended for initial safety-first Phase 6B synthetic prototype** behind a provider-independent `VoiceTutorAdapter`.
