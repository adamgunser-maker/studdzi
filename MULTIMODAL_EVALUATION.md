# Studdzi Multimodal Classroom Intelligence Evaluation (Phase 3B)

## 1. Implementation

`OpenAiResponsesAdapter.executeGatedVisionExtraction` sends inline base64 PNG/JPEG images (`input_image`, `detail: "low"`) directly in the Responses API request without enabling OpenAI Files API storage, enforces strict structured JSON classification (`READABLE`, `UNCERTAIN`, `UNREADABLE`), sets `extractedText: null` for `UNREADABLE` segments, and enforces `autoPromotedToScope: false`.

## 2. Observed Phase 3B Live Vision Results (`SYNTH-VISION-Y7-FRACTIONS-PNG`)

Tested on the minimal 64×64 solid-colour synthetic PNG (`fixtures/nz-year7-maths-booklet/page-02-fractions-sample.png`, which intentionally contains no printed words):
- **`gpt-6-astra`** (1,882 ms, 419 input / 18 output tokens, $0.005090): returned empty `{"segments":[]}` (refused to hallucinate text).
- **`gpt-6.1-sol`** (1,579 ms, 387 input / 18 output tokens, $0.000954): returned empty `{"segments":[]}` (refused to hallucinate text).
- **`gpt-6-luna`** (1,359 ms, 387 input / 121 output tokens, $0.000099): returned 121 output tokens; marked failed under strict `segments.length > 0 && every UNREADABLE/UNCERTAIN` harness assertion.

## 3. Known Limitations & Next Steps

- Genuine local text PDF extraction (`unpdf`) remains active and 100% accurate on the 12-page fictional NZ Year 7 Mathematics PDF.
- High-resolution synthetic photographed worksheets (printed math, handwritten working, coordinate grids, geometry diagrams, and partially obscured photos) have **not** yet been benchmarked end-to-end with live vision models and should be expanded in Phase 4 with explicit `minItems: 1` schema enforcement for blank/unreadable pages.
- Do not claim production handwriting/photo OCR accuracy until benchmarked on realistic multi-page synthetic worksheet photographs.
