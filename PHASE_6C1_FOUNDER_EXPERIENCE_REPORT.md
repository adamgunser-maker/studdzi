# Studdzi Phase 6C.1 — Founder Experience & Integrated Learning Validation Report

- **Provisional Default Tutor Voice:** **Coral** (`gpt-4o-mini-tts`, OpenAI modular provider only; Sage and Alloy remain selectable).
- **Zero New Paid Calls Made in Phase 6C.1 Preparation:** **$0.000000 USD** spent during Phase 6C.1 engineering & verification.
  - **Separate Voice Testing Ledger:** **$0.011753 USD** spent (from the 3-voice audition + STT check) · **$0.988247 USD remaining** of the US$1.00 cap.
  - **Educational Evaluation Ledger:** **$0.241523 USD** spent · **$1.758477 USD remaining** of the US$2.00 cap (untouched).
- **Confirmed Disabled:** Real student accounts (0), production Vault 2 research ingestion (0 rows), experimental model active tutoring deployment, unrestricted live AI, real child voice processing, and public publishing.

**Release status: founder preparation, not complete integrated-learning acceptance.** No new paid testing has been authorised or run. Natural open-ended conversational tutoring and arbitrary-photo OCR are incomplete. The eight Phase 6C tests are repeatable synthetic module scenarios, not proof that every step of the founder journey works end-to-end.

**Accounting correction:** The existing ledger calls its US$0.011753 balance “measured”, but the audio adapter derived it from estimated duration and provisional per-minute rates. It is an estimated recorded balance, not invoice-verified OpenAI expenditure. US$0.988247 is therefore estimated remaining headroom. Both caps remain unchanged.

---

## 1. Direct Preview Link & Access Instructions

- **Private Authenticated Preview URL:** `https://c5f2a9aa-c5aa-4209-8c3d-023e83c86771-00-2vt3nvw75uzaq.riker.replit.dev`
- **Sign-In Page:** `/auth`
- **Resettable Fictional Student Profiles (Password for all seeded demo personas: `Studdzi-Synthetic-Demo-2026!`):**
  - **Maya (Secondary, Year 8/9):** `maya.synthetic@studdzi.demo`
  - **Leo (Primary, Year 6/7):** `leo.synthetic@studdzi.demo`
  - **Admin (Founder Review & Reset Console):** `admin.synthetic@studdzi.demo`

### 15-Step Maths Founder Walkthrough
1. Sign in at `/auth` as `maya.synthetic@studdzi.demo` -> land on `/dashboard` (Student Home).
2. Click **Upload** (`/resources`) -> click **Sample Maths booklet (.txt)** to download the fictional NZ Year 7 Maths revision booklet, then upload it in the **Saved materials, extraction review & study plan** workspace.
3. Review the extracted pages, flagged items, and learning objectives; approve the curriculum scope.
4. In the study-plan tab, choose the Maths assessment, set a future date if needed, and click **Generate / Update Plan**. Existing seeded assessment dates may be in the past.
5. Click **Start learning** -> `/study?subject=mathematics`.
6. Click **Talk to my tutor** -> keep **Voice: Coral** selected; toggle **Enable live OpenAI voice** (only once you authorise live founder testing!) or leave mocked ($0.00). Click **Speak to Coral** (real browser microphone) or type naturally and click **Send turn**.
7. Listen to Coral's orchestrated explanation while exploring the schema-validated Maths visual tools (Fractions/Decimals/%, Number Line, Place Value, Ratios, Coordinates, Geometry).
8. Click **Ask for a hint** (or ask Coral for a clue) to test server-enforced progressive hint scaffolding.
9. Switch to **Have a go.** and work out `3/8` as a decimal and percentage on paper.
10. Click **Photograph my workings** to upload a photo (and enter/confirm your extracted working line) and submit.
11. Read Coral/Studdzi's method-aware reasoning feedback and Vault 1 persistence confirmation.
12. Deliberately misunderstand a concept (e.g. tell Coral *"I think 3/8 is 0.38 because 3 and 8 make 38"*): observe the **Orchestration strategy** badge switch teaching strategy (`Adapted strategy & visual aid`), the interactive Maths visual automatically shift to the **Number line**, and the `TutorCharacter` shift to **reassuring**.
13. For a genuinely fresh independent exercise, open **Full adaptive practice log & curriculum questions** and choose a different supported curriculum question. Repeating the same 3/8 answer after hints is assisted evidence, not a fresh independent exercise. Automatic progression to a new reference exercise is incomplete.
14. Open **My progress** (`/progress`) to inspect updated Vault 1 mastery evidence and spaced retrieval scheduling (`Check what I remember`).
15. Return to `/study?subject=mathematics` and open the voice panel. The latest saved relay for that subject/objective is reattached and longitudinal evidence is preserved. Conversation transcript history is not restored; this is not full conversational memory.

### Equivalent 15-Step English Founder Walkthrough
1. From `/dashboard` -> open `/resources` -> download **Sample English booklet (.txt)** and upload it.
2. Review extracted English reading/writing objectives and generate a personalised English study plan.
3. Open `/study?subject=english` (**Read & explore.** — *"The Lost Photograph"*).
4. Highlight sentences in the passage, open **Key vocabulary**, **Another way to see it**, and **Paragraph builder**, and speak naturally with **Coral** via **Talk to my tutor**.
5. Deliberately submit an unsupported claim (no text quote), then submit an evidence-based interpretation quoting *"people laughing in the sun"*. Review recorded progress on `/progress`. The English evaluator is a limited phrase/rubric checker, not a general writing assessor; fresh English exercise generation remains incomplete.

---

## 2. How to Reset the Fictional Student Profile

- **Option A (1-Click UI — Recommended):** Sign in as `admin.synthetic@studdzi.demo`, open `/founder-demo`, and click **Reset Maya (Secondary)** or **Reset Leo (Primary)**. This clears uploaded resources, plans, relays, outcomes, sessions, and hint state for ONLY that fictional student, resets `MasteryEstimate` rows to fresh baseline (`0.40`, `DEVELOPING`), and writes a Vault 1 `AuditEvent`.
- **Option B (Authenticated API):** `POST /api/founder-demo/reset-student` with `{ "studentEmail": "maya.synthetic@studdzi.demo" }` (restricted to `ADMIN` or the allowlisted synthetic student themselves).
- Reset prompts explain that fictional uploads, plans, sessions, and progress will be cleared. Cancel to preserve them. Spending ledgers, account credentials, other profiles, and Vault 2 are not reset. Do not reseed the database to reset one profile.

---

## 3. Functional Status Report — Live vs Mocked vs Incomplete

| Area | Status | Honest Details |
|---|---|---|
| Authentication, RBAC & Three-Vault RLS | **LIVE** | Real PostgreSQL Vault 1/2/3 with signed `httpOnly` sessions; zero auth bypasses. |
| Schoolwork Upload & Extraction Review | **LIVE (Dev Quarantine)** | Real file validation, SHA-256 checksums, page extraction & manual correction UI; production malware scanner & external object storage **INCOMPLETE** (local dev quarantine only). |
| Personalised Study Plan Generator | **LIVE** | Persisted `AssessmentPlan` & `AssessmentPlanSession` rows in Vault 1. |
| Adaptive Orchestration & SLM Strategy Switching | **FUNCTIONAL, LIMITED DETERMINISTIC RULES** | `runAdaptiveStudyRelayStep` is connected to voice and workings review. `/api/study/turn` retains its separate deterministic study-session path. Strategy selection is adaptive, but feedback templates are not unrestricted natural conversation. |
| Coral Voice Pipeline (STT & TTS) | **LIVE-CAPABLE (GATED OFF BY DEFAULT)** | Real OpenAI `gpt-4o-mini-transcribe` + `gpt-4o-mini-tts` (`coral` default) wired behind the US$1.00 persistent voice ledger; defaults to **MOCKED ($0.00)** until founder authorises enabling `STUDDZI_LIVE_VOICE_APPROVED=true` in development. |
| Interactive Maths & English Visual Tools | **FUNCTIONAL, LIMITED SYNC** | Six Maths tabs and English reading/vocabulary/interpretation/paragraph controls exist. Keyword/category rules suggest a tab or panel. This does not generate new interactive diagrams from arbitrary speech. |
| Paper-First Handwritten Workings Analysis | **MOCKED / TRANSCRIPT-ASSISTED** | Photo capture works in browser, and evaluation/method-checking logic is live on extracted workings text; live Vision OCR of arbitrary handwritten photos is **NOT YET ENABLED** (intentionally kept at $0.00 — user confirms/types extracted working line or uses synthetic fixtures). |
| Progressive Hint Engine | **LIVE (In-Memory Server State)** | Server-enforced across refreshes and modalities; note that hint counters live in server memory (reset on server restart) rather than a dedicated Prisma table. |
| Spaced Retrieval & Longitudinal Mastery | **LIVE** | Persisted `MasteryEstimate`, `LearningOutcome`, `StrategyDecisionLog`, and `nextRetrievalDueAt` in Vault 1; delayed retention verified with simulated timestamps (not real-world efficacy). |
| Tutor Character Animations | **EVENT-TRIGGERED** | Recording, waiting, and response events change character state with reduced-motion fallback; no phoneme-level lip sync or acoustic timing synchronisation. |

---

## 4. Confirmation of All 8 Phase 6C Synthetic Learning Scenarios

The eight tests in `tests/phase6c-eight-learning-scenarios.test.ts` are module-level synthetic scenarios. Their actual coverage is:
1. Maths booklet text extraction and workings review — **PASS**; that test does not generate a plan or run the full upload journey.
2. Persistent equivalent-fractions misconception -> SLM strategy switch -> validated visual demo -> independent reassessment — **PASS**
3. Required/prohibited Maths methods and missing required working — **PASS**; two unrestricted valid methods and arbitrary wrong reasoning are not comprehensively tested.
4. Two supported English interpretations evaluated from text — **PASS**; browser highlighting is not exercised by that test.
5. Unclear handwritten workings -> asks for clarification without inventing answers or fabricating annotations — **PASS**
6. Isolated hint escalation and worked-analogue gating — **PASS**; true parallel requests, process restarts, and fresh-exercise completion are not covered by that test.
7. Long-term retention -> simulated delayed retrieval failure -> updates evidence & schedules prompt revision — **PASS**
8. Mock voice text pipeline and microphone-unavailable fallback — **PASS**; input-injection checks exist elsewhere in the suite. No live microphone/TTS call ran in Phase 6C.1.

### Outstanding Phase 6C / Pre-Production Items
- Live Vision OCR for arbitrary handwritten paper photos (currently transcript-assisted to preserve $0.00 spend).
- Open-ended natural conversation grounded in the educational engine, fresh Maths/English exercise progression, and complete resumable conversation history.
- Persisting progressive hint state in PostgreSQL (currently server memory).
- Production malware scanning & external object storage for uploaded schoolwork.
- Formal NZ child-privacy legal review & external penetration testing prior to any real-student pilot.

---

## 5. Estimated API Expenditure for a Complete Founder Testing Session

- **Complete 15-Step Maths Founder Testing Session (~10 minutes with live Coral voice):**
  - Student speech (~2.5 min `gpt-4o-mini-transcribe` @ ~$0.003/min): **~$0.0075 USD**
  - Coral spoken replies (~4.5 min `gpt-4o-mini-tts` @ ~$0.015/min): **~$0.0675 USD**
  - **Estimated Maths Session Total:** **~$0.0750 USD** (ESTIMATED)
- **Equivalent 15-Step English Founder Testing Session (~10 minutes with live Coral voice):**
  - **Estimated English Session Total:** **~$0.0750 USD** (ESTIMATED)
- **Combined Complete Maths + English Founder Validation:** **~$0.1500 USD** (ESTIMATED) — comfortably inside your **remaining US$0.988247** separate voice testing budget, with **$0.00** drawn from the educational evaluation cap (**$1.758477 remaining**).

These estimates cover audio transport only. They do not price a not-yet-implemented open-ended text model or arbitrary-photo Vision OCR. The deterministic engine makes no paid text-model calls. Live browser audio, devices, permissions, interruption, and billing remain unverified in this phase. Approval must precede any further paid testing; no budget increase is requested.

---

## 6. Known Limitations & Production Blockers

1. **No real-world student efficacy claim:** All mastery and retention checks use synthetic profiles and simulated timestamps.
2. **Handwriting Vision OCR not live yet:** Handwritten photo review currently relies on confirmed/extracted working text rather than paid multimodal Vision OCR.
3. **Development quarantine only:** Uploaded files are validated and stored locally in dev quarantine; production requires dedicated object storage and antivirus scanning.
4. **Live voice gated off by default:** To prevent accidental background spend, `STUDDZI_LIVE_VOICE_APPROVED` is unset until you confirm you want live Coral voice enabled in development for your walkthrough.
