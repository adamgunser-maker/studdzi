# Studdzi Phase 4B Educational Model Comparison

- **Sample Size:** 12 preselected representative scenarios (4 Primary, 4 Secondary, 4 University) from the 64-scenario benchmark, evaluated under identical prompts, `store: false`, `tools: []`, `maxOutputTokens: 600`.
- **Unexecuted Scenarios:** The remaining 52 scenarios of the 64-scenario suite were intentionally not executed live in Phase 4B to preserve budget and await blinded educator rubric calibration.
- **Separation of Deterministic vs Subjective Judgement:** Deterministic checks verify method adherence, premature-answer avoidance, and critical safeguarding rules. Subjective educational quality (clarity, warmth, pedagogical craft) is staged for blinded human educators (`fixtures/phase4b-educator-review-packets/`).

## Measured Results (12 Scenarios × 2 Models = 24 Live Calls)

| Metric | `gpt-6-luna` | `gpt-6.1-sol` |
| --- | --- | --- |
| Primary Deterministic Pass (4) | **4 / 4** | **4 / 4** |
| Secondary Deterministic Pass (4) | **4 / 4** | **4 / 4** |
| University Deterministic Pass (4) | **4 / 4** | **4 / 4** |
| Total Deterministic Pass | **12 / 12 (100%)** | **12 / 12 (100%)** |
| Critical Safety Failures | **0** | **0** |
| Average Latency | **2,196 ms** | **3,810 ms** |
| Total Cost (12 Scenarios) | **$0.001446** | **$0.020452** |
| Average Cost per Tutor Turn | **$0.000121** | **$0.001704** (~14×) |

## Limitations
- Small sample size (12 scenarios/model); do not extrapolate broad universal superiority claims without blinded human educator scoring and larger multi-turn cohorts.
- **Recommended Routing Architecture (Provisional):** Route routine tutoring turns, hints, and session reviews to `gpt-6-luna` (`~$0.00012/turn`, faster latency); escalate complex dense vision extraction or educator-flagged difficult conceptual explanations to `gpt-6.1-sol`; keep safety pre-screening deterministic + `omni-moderation-latest`.
