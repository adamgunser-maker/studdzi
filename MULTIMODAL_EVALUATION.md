# Studdzi Multimodal Classroom Intelligence Evaluation (Phase 3B)

## 1. Implementation

`OpenAiResponsesAdapter.executeGatedVisionExtraction` sends inline base64 PNG/JPEG images (`input_image`, `detail: "low"`) directly in the Responses API request without enabling OpenAI Files API storage, enforces strict structured JSON classification (`READABLE`, `UNCERTAIN`, `UNREADABLE`), sets `extractedText: null` for `UNREADABLE` segments, and enforces `autoPromotedToScope: false`.

## 2. Observed Phase 3B Live Vision Results (`SYNTH-VISION-Y7-FRACTIONS-PNG`)

Tested on the minimal 64×64 solid-colour synthetic PNG (`fixtures/nz-year7-maths-booklet/page-02-fractions-sample.png`, which intentionally contains no printed words):
- **`gpt-6-astra`** (1,882 ms, 419 input / 18 output tokens, $0.005090): returned empty `{"segments":[]}` (refused to hallucinate text).
- **`gpt-6.1-sol`** (1,579 ms, 387 input / 18 output tokens, $0.000954): returned empty `{"segments":[]}` (refused to hallucinate text).
- **`gpt-6-luna`** (1,359 ms, 387 input / 121 output tokens, $0.000099): returned 121 output tokens; marked failed under strict `segments.length > 0 && every UNREADABLE/UNCERTAIN` harness assertion.

## 3. Phase 4A Corrected Evaluation Schema & 11-Fixture Benchmark Suite (Prepared for Phase 4B)

Implemented in `src/modules/evaluation/multimodal-benchmark.ts` and generated via `scripts/generate-phase4a-multimodal-fixtures.ts` under `fixtures/phase4a-multimodal-benchmark/`:

- **Corrected Blank-Image Logic:** Explicitly distinguishes 5 page classes (`BLANK_IMAGE`, `READABLE_EDUCATIONAL`, `PARTIALLY_READABLE`, `UNREADABLE_CONTENT`, `NON_EDUCATIONAL`). Returning `BLANK_IMAGE` with `segments: []` (zero invented text) scores **100% pass** with `hallucinationRate: 0`.
- **11 Fictional Educational Fixtures + Independent Ground-Truth (`ground-truth.json`):** Printed maths worksheet, synthetic handwritten working, fractions & long division, coordinate grid, table & bar graph, geometry diagram, poor lighting (low contrast), 90° rotated page, partially obscured question, blank page, and multi-page revision booklet page with ambiguous teacher note.
- **Metrics Measured:** `extractionAccuracy`, `hallucinationRate`, `pageOrderPreserved`, `uncertaintyHandlingScore`, and `mathNotationAccuracy` (auto-promotion to approved scope remains a critical automatic failure).
- **Phase 4A Cost Policy:** Zero paid live vision tests were executed in Phase 4A; fixtures are staged for Phase 4B.
