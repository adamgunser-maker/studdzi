# Studdzi 4-Way Strategy Selection Benchmark (Phase 5B Section 6)

Evaluated via `src/modules/evaluation/phase5b-strategy-benchmark.ts` across **450 held-out synthetic contexts**, **300 distribution-shift contexts**, and **4 explicit deterministic-wins out-of-distribution / explicit-action contexts**.

| Approach | Held-Out Acc | Shift Acc | Det-Wins OOD Acc | Held-Out Abstain | Avg Latency |
| --- | --- | --- | --- | --- | --- |
| A. Fixed Strategy (`explicit-instruction`) | 0.0% | 0.0% | 0.0% | 0.0% | 0.0010 ms |
| B. Curriculum-Aware Non-Adaptive | 22.0% | 26.0% | 25.0% | 0.0% | 0.0020 ms |
| C. Deterministic Adaptive SLM v0.4.0 | 37.6% | 32.0% | **100.0%** | 0.0% | 0.0036 ms |
| D. Experimental Statistical SLM v0.5.0 (Shadow) | **57.6%** | **58.0%** | **75.0%** (Lost to C) | 57.3% | 0.0427 ms |

## Honest Findings & Failure Cases
1. On in-distribution synthetic contexts where the statistical model has learned context×strategy affinities, `slm-statistical-prototype-0.5.0` outperformed deterministic v0.4.0 (`57.6%` vs `37.6%`) while conservatively abstaining back to v0.4.0 on `57.3%` of low-margin/uncertain cases.
2. **Where Statistical v0.5.0 Performs Worse:** On explicit learner-action triggers (`HINT`, `END_REVIEW`, `PRACTICE_QUESTION`) and unseen out-of-distribution misconceptions outside its 5-strategy action space, Statistical v0.5.0 scored `75.0%` vs `100.0%` for Deterministic v0.4.0 — confirming that deterministic hard rules remain essential.
