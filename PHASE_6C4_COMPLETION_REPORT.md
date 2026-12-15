# Studdzi Phase 6C.4 — Critical Conversational Intelligence Investigation & Fix Report

## 1. Confirmed Root Cause (Supported by Database & Log Evidence)

Forensic inspection of PostgreSQL Vault 3 (`AiSpendingLedgerEntry`), Vault 1 (`TutorMessage`), and workflow logs confirmed **three compounding root causes**:

1. **Live OpenAI `gpt-6.1-sol` calls FAILED on all 4 founder turns and silently fell back to deterministic local mode ($0.00 spent):**
   - Vault 3 recorded 4 `FAILED` entries (`cmxo429oy0009xbd70nd9e86x`, `cmxo434lb000gxbd7bfih6uhc`, `cmxo43j7d000nxbd7jcp5j0gm`, `cmxo440zt000uxbd7o11lwran`) on `phase6c3-founder-live-tutor` with `inputTokens = 0`, `outputTokens = 0`, `actualEstimatedCostUsd = 0`, `errorCode = "Error"`.
   - `controlled-conversational-adapter.ts` was calling `POST https://api.openai.com/v1/chat/completions` without `reasoning` configuration, whereas `gpt-6.1-sol` is a reasoning model already proven across 135 reconciled Vault 3 calls on **`POST https://api.openai.com/v1/responses`** with `reasoning: { effort: "low" }`, `tools: []`, `tool_choice: "none"`, `store: false`.
   - Furthermore, `pricing-and-spending.ts` logged only `err.name` (`"Error"`) instead of `err.message`, masking the exact HTTP status code.
2. **Rigid Orchestration Misclassified Confusion as a Partial Mathematical Answer and Repeated It Verbatim:**
   - Because `conversation-engine.ts` only checked two narrow regexes (`asksForHint`, `asksAnotherWay`), messages like `"can you show me what my workings should look like this time"`, `"i dont know what that means"`, and `"i still dont know what that means"` all fell into `evaluateWorkingsSubmission(...)`.
   - The catch-all branch in `progressive-hint-engine.ts` returned `"Good start — make sure your workings show both the decimal (from 3 ÷ 8) and the percentage (decimal × 100)."` on every single turn — giving meaningless praise, recording fake engagement, and repeating the exact same sentence three times in a row.
3. **Interactive Fraction Explorer Leaked the Complete Exercise Answer Before Attempt:**
   - `maths-3-8-decimal-pct` opened `InlineEducationalTool` pre-set to `3/8` and rendered `3/8 = 0.375 = 37.5%` and `3 ÷ 8 = 0.375` right inside the welcome message. `maths-number-line` and `maths-geometry` similarly auto-computed answers in place.

---

## 2. Architectural Changes Implemented

- **Switched Live Text & Handwriting Vision to Proven OpenAI Responses API (`src/modules/tutor/controlled-conversational-adapter.ts`):**
  - Both `generateControlledTutorReply` and `analyseHandwrittenWorkingsPhoto` now call `POST https://api.openai.com/v1/responses` with `reasoning: { effort: "low" }`, `tools: []`, `tool_choice: "none"`, `store: false`, `max_output_tokens: 420`, and full multi-turn `input` history + `input_image` vision support.
  - `pricing-and-spending.ts` now stores `${err.name}:${err.message}` (truncated safely) in `AiSpendingLedgerEntry.errorCode` for clear diagnostics.
- **Unshackled Genuine Model Reasoning Within Essential Safeguards:**
  - Replaced rigid deterministic wording overrides with structured educational context (`studentIntent`, `consecutiveConfusionCount`, `termAskedAbout`, active exercise, required teacher method, progressive hint tier, cross-session memory) plus non-negotiable curriculum, academic-integrity, and child-safety boundaries.
- **Generalisable Conversational Intent Classifier (`src/modules/tutor/conversational-intent.ts`):**
  - Cleanly distinguishes `EXPRESSION_OF_CONFUSION`, `QUESTION_ABOUT_TERMINOLOGY`, `REQUEST_FOR_PREREQUISITE`, `REQUEST_FOR_ALTERNATIVE_EXPLANATION`, `REQUEST_FOR_HINT`, `REQUEST_FOR_HELP`, `REQUEST_TO_CONTINUE`, `ATTEMPTED_ANSWER`, and `MISCONCEPTION` across Maths & English with informal spelling and repeated-confusion tracking.
  - Confusion, terminology, prerequisite, and help turns NEVER invoke `evaluateWorkingsSubmission`, NEVER emit generic praise (`"Good start"`), and NEVER record mastery evidence.
- **Adaptive Fallback Without Verbatim Repetition:**
  - Even when live AI is disabled (CI / non-founder) or encounters a provider error, the fallback composer adapts across repeated confusion (plain-language diagnostic -> everyday chocolate-bar / movie-scene analogy -> parallel worked example on `1/4` without revealing `3/8`).
- **Interactive Diagram Answer-Leakage Prevention (`conversation-engine.ts`, `ConversationalTutorWorkspace.tsx`):**
  - Added explicit `mode` (`teaching_demo` | `worked_analogue` | `guided_practice` | `independent_assessment`) and `protectedExerciseFraction` guard.
  - `maths-3-8-decimal-pct` now opens on a worked analogue (`1/4`, clearly labelled `WORKED EXAMPLE`) and hides calculated decimal/percentage readouts whenever the explorer is in guided/independent mode or set to the active exercise (`3/8`). `maths-number-line` and `maths-geometry` apply the same protection.

---

## 3. Before-and-After Conversational Example (Mocked Local Fallback — Zero Paid Spend)

- **Before (Broken Deterministic Fallback):**
  - Student: *"i dont know what that means"* -> Tutor: *"Good start — make sure your workings show both the decimal (from 3 ÷ 8) and the percentage (decimal × 100)."*
  - Student: *"i still dont know what that means"* -> Tutor: *"Good start — make sure your workings show both the decimal (from 3 ÷ 8) and the percentage (decimal × 100)."* (verbatim repeat + false praise)
- **After (Adaptive Fallback — Mocked; Live `gpt-6.1-sol` via Responses API Ready for Founder Validation):**
  - Student: *"i dont know what that means"* -> Tutor: *"No worries at all — let's slow down and unpack what that means in plain language. Showing your workings just means writing down the short steps you did on paper so someone can follow your thinking, rather than only writing the final number. Which part feels unclear right now: the words used, or how to write the first step?"*
  - Student: *"i still dont know what that means"* -> Tutor: *"My last explanation didn't click — let's step back and use an everyday picture instead. Imagine sharing 1 chocolate bar equally between 4 friends: writing the fraction 1/4 means '1 divided by 4', which gives 0.25 of a bar each, or 25% of the bar. Does thinking of a fraction as 'top number shared by bottom number' feel clearer?"*
  - Student: *"huh im still lost"* -> Tutor shows a short two-line parallel worked example for `1/4` (`1 ÷ 4 = 0.25`, `0.25 × 100 = 25%`) without ever revealing `3/8`.

---

## 4. Spending & Governance Status

- **Actual Recorded Educational Evaluation Spend:** **$0.241523 USD** (135 reconciled entries; 4 failed Phase 6C.3 attempts incurred **$0.000000 USD**).
- **Remaining Authorised Phase 6C.3 Founder Allowance:** **$0.500000 USD** (cumulative ceiling **$0.741523 USD**; overall US$2.00 cap unchanged).
- **Voice Status:** Disabled; zero funds transferred from voice budget.
- **Real Student Access / Publishing / Production Research Ingestion:** Disabled.
