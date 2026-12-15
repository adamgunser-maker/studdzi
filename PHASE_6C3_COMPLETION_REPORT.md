# Studdzi Phase 6C.3 — Live Intelligent Tutor Founder Validation Completion Report

- **Phase 6C.3 Automated Paid API Spend:** **$0.000000 USD** (zero automated paid API calls initiated; live requests are initiated exclusively by the authorised founder's interactions).
- **Authorised Additional Allowance:** **US$0.50** from the existing US$2.00 educational evaluation cap (unchanged).
  - **Prior Educational Evaluation Spend:** **$0.241523 USD** (135 reconciled entries in PostgreSQL Vault 3 `AiSpendingLedgerEntry`).
  - **Enforced Phase 6C.3 Cumulative Educational Ceiling:** **$0.741523 USD** (US$0.50 remaining for founder validation; US$1.758477 total remaining under the US$2.00 cap).
- **Voice Budget & Status:** **DISABLED** (`STUDDZI_LIVE_VOICE_APPROVED` unset; no funds transferred from the separate US$1.00 voice ledger, which remains untouched at $0.011753 estimated prior audition balance).

---

## 1. Verified OpenAI Model & Official Pricing

Verified on **2026-12-15** via live read-only `GET https://api.openai.com/v1/models` (HTTP 200) and official OpenAI documentation (`https://developers.openai.com/api/docs/models/gpt-6.1-sol` & `https://developers.openai.com/api/docs/pricing`):

| Model ID | API Availability | Modalities | Standard Input / 1M | Cached Input / 1M | Standard Output / 1M | Role |
|---|---|---|---:|---:|---:|---|
| **`gpt-6.1-sol`** | **Verified Live (HTTP 200)** | `text`, `image` -> `text` (1.05M ctx) | **$2.00** | **$0.10** | **$10.00** | **Active Default (`STUDDZI_LIVE_TUTOR_MODEL`)** |
| `gpt-6.1-terra` | Verified Live (HTTP 200) | `text`, `image` -> `text` | $1.00 | $0.05 | $5.00 | Configurable balanced alternative |
| `gpt-6-luna` | Verified Live (HTTP 200) | `text`, `image` -> `text` | $0.10 | $0.01 | $0.50 | Configurable low-cost high-volume alternative |

- **Model Configurability:** Controlled via `STUDDZI_LIVE_TUTOR_MODEL` in development env vars. Any model ID missing from `VERIFIED_OPENAI_PRICING` fails closed (`UNVERIFIED_MODEL_PRICING`) rather than issuing unpriced paid calls.
- **Representative Session Cost Estimate (`gpt-6.1-sol`, 12 text turns + 2 handwritten photos):** **~$0.0582 USD** (`ESTIMATED`; actual cost is measured and reconciled from OpenAI's returned `usage.prompt_tokens` and `usage.completion_tokens` on every live request).

---

## 2. Live Text & Multimodal Handwriting Vision Status

- **Live Text Conversation:** **ENABLED** exclusively for the explicitly authorised founder testing account (`maya.synthetic@studdzi.demo`) in `development` via `STUDDZI_LIVE_TEXT_VISION_APPROVED=true` and `STUDDZI_LIVE_TEXT_VISION_ALLOWED_EMAILS=maya.synthetic@studdzi.demo`.
  - Connected directly to Studdzi's educational orchestration engine (curriculum scope, teacher classroom methods, PostgreSQL progressive hints, independent paper-first practice, automatic fresh-exercise progression, and multi-layer child safeguarding + output leak/personality screening).
  - Responds naturally to unexpected questions, misunderstandings, and requests for alternative explanations without substituting canned responses when live mode is active.
  - Clearly identifies live vs fallback mode in API responses (`providerMode`, `modelId`, `fallbackReason`) and in a subtle top-bar indicator (`Live · gpt-6.1-sol` vs `Local fallback (...)`).
- **Live Multimodal Handwriting Vision:** **ENABLED** for the authorised founder account via `gpt-6.1-sol` Vision (`analyseHandwrittenWorkingsPhoto`).
  - Inspects uploaded photographs of handwritten workings directly, transcribes genuinely readable steps, evaluates reasoning, identifies specific conceptual/arithmetic errors, and passes that verified analysis into the tutor reply.
  - Strictly anti-fabrication: only asks for clarification when critical handwriting is genuinely blurry, cropped, or illegible (never requires manual transcription when the photo is readable).

---

## 3. Natural Conversational Memory Status

- **Within-Conversation Memory (`buildManagedConversationContext`):** Full Vault 1 PostgreSQL `TutorMessage` history is loaded on every turn; the latest 10 turns are sent verbatim so the tutor references earlier messages naturally, while older turns are deterministically compacted into a concise token-bounded educational summary.
- **Cross-Session Continuity:** Students can leave, reload, sign out, and return to **Continue homework** without losing conversation history or re-explaining. Recent Vault 1 conversation titles, exercise progression, and PostgreSQL `ProgressiveHintState` tiers are carried automatically into the tutor context.

---

## 4. Server-Side Spending & Security Controls (`src/lib/ai/pricing-and-spending.ts`)

- **Persistent Vault 3 Reservations & Reconciliation:** Every live text or vision request reserves worst-case cost in `AiSpendingLedgerEntry` (`RESERVED`) before calling OpenAI and reconciles actual token usage (`RECONCILED`) or marks `FAILED`.
- **Enforced Server-Side Limits:**
  - Additional Phase 6C.3 allowance: **US$0.50** (`PHASE6C3_ALLOWANCE_EXCEEDED`)
  - Cumulative educational ceiling: **US$0.741523** (`PHASE6C3_CUMULATIVE_CEILING_EXCEEDED`)
  - Existing total educational evaluation cap: **US$2.00** (unchanged)
  - Per-request cap: **US$0.05** (`SINGLE_REQUEST_BUDGET_EXCEEDED`)
  - Concurrency limit: **1 live request at a time** (`CONCURRENCY_LIMIT_EXCEEDED`)
  - Per-conversation limits: **40 live requests** & **10 handwriting images**
  - Token & image bounds: **6,000 input tokens**, **450 output tokens**, **1.5 MB max image size**
  - Emergency kill switch: `STUDDZI_LIVE_TEXT_VISION_KILL_SWITCH=true` OR Vault 3 `AiEvaluationGateControl.emergencyKillSwitch`
  - Fail-closed on unverified model pricing, missing OpenAI usage metrics, or production environment (`NODE_ENV === "production"`).
- **Credential Rotation:** All 5 synthetic development account passwords were rotated in the development PostgreSQL database (never committed to Git); the previously exposed development password is no longer accepted.
- **Disabled by Policy:** Real student registration (0), real child data processing, public publishing, production Vault 2 research ingestion (0 rows), live voice, and unrestricted live AI.

---

## 5. Remaining Mocked Functionality & Known Limitations

- **Homework Document Quarantine:** Homework file uploads run through `documentExtractor` in local development memory/storage rather than external production object storage + antivirus scanning.
- **Non-Founder Synthetic Accounts & CI:** Any account not in `STUDDZI_LIVE_TEXT_VISION_ALLOWED_EMAILS` (and all automated CI runs where `STUDDZI_LIVE_TEXT_VISION_APPROVED` is unset) uses the deterministic local safe fallback at **$0.00** cost.
- **Inline Visual Tool Triggers:** Interactive Maths diagrams and English passage highlighting remain schema-validated deterministic components introduced automatically by the orchestration engine inside chat messages.
- **Single-Process Concurrency Lock:** The concurrency = 1 mutex is in-process (sufficient for single-container development founder validation; multi-instance production would require distributed locking).

---

## 6. Founder Testing Environment & Fictional Homework Booklets

- **Authenticated Fictional Homework Booklets (available immediately after sign-in):**
  - Maths: `/api/founder-demo/sample-booklet?subject=maths` (`fictional-nz-year7-maths-revision-booklet.txt`)
  - English: `/api/founder-demo/sample-booklet?subject=english` (`fictional-nz-year7-english-revision-booklet.txt`)
- **Authenticated Screenshots Verified (Zero Auth Bypass, Zero Paid Spend):**
  - Student Homepage (`/dashboard`), Continuous Conversational Tutor (`/study`), and Student Progress (`/progress`) captured via real `/api/auth/signin` session cookie under synthetic profile Maya.
