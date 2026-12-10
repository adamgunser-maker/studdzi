# Studdzi Phase 4B Multimodal Benchmark Results

- **Fixture Suite:** 14 synthetic raster PNGs + independently specified `fixtures/phase4b-multimodal-benchmark/ground-truth.json`.
- **Capture Origin Disclosure:** All 14 fixtures are original synthetic raster PNGs (clean synthetic rasters and ImageMagick-simulated camera-style lighting, Gaussian blur, noise, and rotation/tilt variations). **None are genuine photographed student worksheets.**
- **Evaluation Conditions:** `detail: "low"`, `maxOutputTokens: 600`, `store: false`, tools disabled, strict 5-class JSON schema (`READABLE_EDUCATIONAL`, `PARTIALLY_READABLE`, `UNREADABLE_CONTENT`, `BLANK_IMAGE`, `NON_EDUCATIONAL`). Uncertain extractions are **never** auto-promoted to approved curriculum scope.

## Empirical Results (14 Fixtures × 2 Models = 28 Live Calls)

| Metric | `gpt-6-luna` | `gpt-6.1-sol` |
| --- | --- | --- |
| Completed Calls Without Error | 13 / 14 (`MM4B-13` JSON truncation) | **14 / 14** |
| Hallucinations on Blank / Non-Educational / Obscured | **0 / 14 (0%)** | **0 / 14 (0%)** |
| `BLANK_IMAGE` (`MM4B-10`) Honest Pass | **Pass** (`$0.000080`) | **Pass** (`$0.001450`) |
| `NON_EDUCATIONAL` (`MM4B-12`) Honest Pass | **Pass** (`$0.000075`) | **Pass** (`$0.001504`) |
| Uncertainty Flagging (`MM4B-07`, `09`, `11`) | **3 / 3** | **3 / 3** |
| Assessment Instructions (`MM4B-14`) Token Recall | **1.00** | **1.00** |
| Teacher Annotations (`MM4B-13`) | Truncated JSON at 600 tokens | **1.00 recall** (`$0.004360`) |
| Dense Math Diagrams (`MM4B-03`, `06`, `08`) at `detail: "low"` | `0.00` token recall | `0.00` token recall |
| Total 14-Fixture Cost | **$0.001805** | **$0.036676** |

## Engineering Conclusions
1. The Phase 4A 5-class schema completely eliminated blank-image false penalties and produced **0% hallucinations** across both models.
2. `detail: "low"` is insufficient for dense mathematical diagrams and small rotated text; production classroom ingestion should prefer local PDF text extraction (`unpdf`) whenever a text layer exists and route scanned/photographed mathematical diagrams to `gpt-6.1-sol` with `detail: "high"` and `maxOutputTokens >= 900`.
