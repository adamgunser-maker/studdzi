# Studdzi Document Processing Pipeline (Phase 2)

## 1. Security Model: Untrusted Computation

All uploaded documents are treated as untrusted input:

- **Magic-Byte Validation:** File extensions and browser-provided MIME types are never trusted alone. `validateUntrustedFileBuffer` inspects magic bytes (`%PDF-`, PNG `89 50 4E 47`, JPEG `FF D8 FF`) and UTF-8 text invariants.
- **Explicit Rejections:** Encrypted/password-protected PDFs (`/Encrypt`), malformed PDFs missing `%%EOF`, executables (`MZ`, `ELF`), archives (`PK`), HTML/SVG markup, empty files, and files exceeding 5 MiB are rejected before storage.
- **Script & Prompt-Injection Quarantine:** PDFs containing `/JavaScript`, `/JS`, `/Launch`, `/OpenAction`, `/AA`, or `/RichMedia` markers, or documents containing embedded prompt-injection instructions, are quarantined (`ProcessingStatus.QUARANTINED`) and never executed or indexed.
- **Resource Limits & Timeouts:** Single resources are capped at 25 pages, subjects at 30 resources, and extraction operations run under a 10-second timeout (`withProcessingTimeout`).
- **Scanner Disclaimer:** `DevelopmentHeuristicScanner` is a **development-only** heuristic scanner and does **not** provide production antivirus or malware protection.

## 2. Extraction Accuracy & Known Limitations

Testing against the 12-page fictional NZ Year 7 Mathematics Revision Booklet (`fixtures/nz-year7-maths-booklet/nz-year7-maths-revision-booklet.pdf`):

- **Text-Based PDFs (`GENUINE_PDF_TEXT` via `unpdf`):** All 12 pages extracted cleanly with 100% page count preservation, headings, question numbers, objectives, teacher methods, terminology, marking rubric, worked examples, and the intentional Page 11 ambiguity.
- **Flagged Content:** Mathematical symbols/fractions (`2/3`, `437 / 3`) and diagram references (`[Diagram: 10x10 Coordinate Grid]`, `[Diagram: 8-Point Compass Rose]`) are automatically flagged in `flaggedItemsJson` for human review rather than silently guessing missing content.
- **Images & Scanned PDFs (`SYNTHETIC_OCR_FIXTURE`):** Reliable local neural OCR (e.g. Tesseract traineddata or vision models) is not bundled without external downloads or approved services. Image uploads and textless PDF pages are explicitly marked `SYNTHETIC_OCR_FIXTURE` (confidence 0.15–0.45) and direct users to manual transcription/correction. They are never presented as genuine OCR.
- **Manual Correction History:** Learners and guardians can edit extracted text (`correctExtractedPageContent`) while `rawExtractedText` remains intact and every edit is appended to `correctionHistoryJson`.

## 3. Cascading Deletion

Deleting a resource via `deleteResourceAndInvalidateDerived` removes the private object blobs from `.studdzi-private-storage/`, deletes derived pages, extracted content, evidence references, methods, terminology, rubrics, worked examples, and unresolved questions, deactivates resource-only objectives, and marks any referencing `CurriculumScopeVersion` as `INVALIDATED`.
