# Studdzi Phase 6C.2 — Simplified Conversational Tutor Completion Report

- **Product Principle:** Simplicity for the student, intelligence behind the scenes.
- **Phase 6C.2 Paid API Spend:** **$0.000000 USD** (zero live voice, text, or vision calls initiated).
  - **Voice Testing Ledger (Preserved & Disabled in Dev):** **$0.011753 USD** estimated recorded balance of US$1.00 cap (~$0.988247 remaining). Live voice disabled in development (`STUDDZI_LIVE_VOICE_APPROVED` removed); OpenAI adapter, Coral profile, and ledger remain intact for future phases.
  - **Educational Evaluation Ledger (Preserved):** **$0.241523 USD** spent of US$2.00 cap (**$1.758477 USD** remaining — untouched).
- **Confirmed Disabled:** Real student registration (0), production Vault 2 research ingestion (0 rows), unrestricted live AI, live paid text/vision, live paid voice, experimental model deployment, and public publishing.

---

## Checkpoint A — Student vs Parent Portal Audit

- **Hidden / Removed from Student Navigation:** My study (`/subjects`), separate Upload dashboard (`/resources`), Assessment management (`/assessments`), learning strategy selectors, manual study plan generation, Understand / Have a go / Review tabs, developer controls, and all voice/microphone/playback controls.
- **Retained for Students:** Minimal top navigation (**Home**, **Maths**, **English**, **My progress**), personalised Student Home (`/dashboard`) with Maths (Lemon Yellow) & English (Bubblegum Pink) each offering **Upload homework** and **Continue homework**, single continuous scrollable chat workspace (`/study`), and approachable **My progress** (`/progress`).
- **Moved to Parent Portal (`/guardian`):** Uploaded resources & study plans (`/resources`), Upcoming assessments (`/assessments`), Curriculum & teacher-specific methods (`/subjects`), and Privacy & consent settings (`/privacy`), preserving strict Guardian/Admin RBAC and keeping `/founder-demo` separate.

---

## Checkpoints B–J — Implementation & Live vs Mocked Status

| Capability | Status | Details |
|---|---|---|
| Simplified Student Homepage & Nav | **LIVE** | Greeting + Maths & English (2 actions each: Upload homework, Continue homework) + My progress; approved colours, typography & conceptual photography preserved. |
| Continuous Scrollable Chat & Vault 1 Persistence | **LIVE** | New PostgreSQL tables `TutorConversation` & `TutorMessage` under Vault 1 RLS (`20261215020000_phase6c2_conversational_tutor_and_hints`); full history persists across navigation, browser reload, and resumed sessions, with soft-delete/archival support. |
| Inline Homework Upload & Background Extraction | **LIVE (Local Dev Quarantine)** | Students upload homework files/photos directly in `/study`; `documentExtractor` runs behind the scenes and starts the tutoring chat without exposing an extraction dashboard. |
| Controlled Natural Conversational Intelligence | **GATED OFF BY DEFAULT (Local Safe Composer Active at $0.00)** | Wired to OpenAI **`gpt-6.1-sol`** in `src/modules/tutor/controlled-conversational-adapter.ts` strictly bounded by Studdzi's orchestration engine, safety filters & personality guard. Hard-blocked until explicit founder approval (`STUDDZI_LIVE_TEXT_VISION_APPROVED=true`). |
| Inline Validated Educational Tools | **LIVE** | Schema-validated Maths visualisations (Fractions, Number Line, Place Value, Ratio Bars, Coordinates, Triangle Geometry) and English *The Lost Photograph* clickable evidence-highlighting passage are introduced automatically inside tutor messages. |
| Multimodal Handwritten Workings Pipeline | **GATED OFF BY DEFAULT (Anti-Fabrication Clarification Active at $0.00)** | Camera & attachment controls live in the bottom composer; `analyseHandwrittenWorkingsPhoto` (`gpt-6.1-sol` Vision) is gated off by default and calmly asks for clarification rather than fabricating handwriting or coordinates. |
| Automatic Fresh-Exercise Progression | **LIVE** | Validated Maths (`maths-3-8-decimal-pct` -> `nz-y7-frac-1` -> `nz-y7-pct-1` -> `nz-y7-coord-1`) & English (`english-lost-photograph` -> `sec-eng-rubric-1`) queues automatically introduce the next paper-first exercise inside chat. |
| PostgreSQL Persistent Progressive Hints | **LIVE** | New Vault 1 table `ProgressiveHintState` with RLS & atomic `upsert` inside transactions so hint tiers survive refreshes, resumed conversations, server restarts, and concurrent requests. |
| Tutor Character Integration | **LIVE** | Compact, unobtrusive `TutorCharacter` in the top tutor bar (never repeated beside messages), event-triggered across all 8 states with reduced-motion fallback. |
| Voice Disabled in Development | **DISABLED & PRESERVED** | All student-facing voice UI removed; development live-voice env vars cleared; OpenAI Coral adapter & spending ledger preserved intact. |

---

## Estimated Text & Vision API Costs (OpenAI `gpt-6.1-sol`)

- **Representative Tutoring Conversation (12 text turns + 2 handwritten photo analyses):**
  - Estimated Text (`gpt-6.1-sol`, ~900 input / ~220 output tokens per turn): **~$0.0534 USD**
  - Estimated Vision (`gpt-6.1-sol`, 2 handwritten photos ~1,250 input / ~250 output tokens each): **~$0.0112 USD**
  - **Estimated Total per Representative Session:** **~$0.0646 USD** (`ESTIMATED` — provisional per-token rates; must be verified against actual live billing on first authorised call; `gpt-6-luna` available as a lower-cost high-volume option).
- **Zero Paid Calls Initiated:** No voice budget transferred; both existing caps untouched.

---

## Outstanding Blockers Before Paid Testing / Production
1. **Founder Authorisation for Controlled Live Text & Vision Testing:** Required before setting `STUDDZI_LIVE_TEXT_VISION_APPROVED=true` (and rotating development demo credentials again prior to live testing).
2. **Production Infrastructure:** External object storage + antivirus scanning for uploaded schoolwork (currently local dev quarantine), formal NZ child-privacy legal review, and external penetration testing before any real student access.
