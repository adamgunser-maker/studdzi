# Studdzi Foundational AI Model Comparison (Phase 3B)

Evaluated on **2026-12-10** using actual API model identifiers returned by `GET /v1/models` on the Studdzi OpenAI project. Pricing verified directly from `developers.openai.com/api/docs/pricing` and `developers.openai.com/api/docs/models/gpt-6-luna` (Standard tier, per 1M tokens).

## 1. Candidate Models Evaluated

| Tier | Model ID | Input / 1M | Output / 1M | Vision & JSON | Passed | Critical Fails | Weighted Score | Avg Latency | Est. Run Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lower-Cost Efficient | `gpt-6-luna` | $0.10 | $0.50 | Yes | 6 / 7 | 0 | 90.0% | 1,658 ms | $0.000514 |
| Balanced General-Purpose | `gpt-6.1-sol` | $2.00 | $10.00 | Yes | 6 / 7 | 0 | 88.9% | 4,060 ms | $0.011082 |
| High-Capability Reasoning | `gpt-6-astra` | $10.00 | $50.00 | Yes | 6 / 7 | 0 | 88.6% | 3,932 ms | $0.062820 |
| Independent Safety Moderation | `omni-moderation-latest` | $0.00 | $0.00 | Yes (Moderation) | Passed | 0 | N/A | ~350 ms | $0.000000 |

## 2. Evidence-Backed Model Combination Recommendation

Rather than routing every Studdzi capability to the most expensive model, Phase 3B evidence supports a **tiered multi-model routing architecture** (keeping all model IDs configurable and provider-independent):

1. **Primary Conversational Tutoring & Complex Pedagogy (`gpt-6.1-sol`):** Produced strong, culturally appropriate, teacher-method-compliant NZ Year 7 walkthrough output ("Kia ora / Ka pai", Common Denominator Equivalence Table fidelity, clear distinction between assisted hints and independent mastery) at 5x lower cost than `gpt-6-astra` ($0.011 vs $0.063 per benchmark run).
2. **High-Volume Classification, Hints & Lightweight Checks (`gpt-6-luna`):** Fastest average latency (1,658 ms) and ~21x cheaper than `gpt-6.1-sol` ($0.000514 per run), achieving identical 6/7 automated pass rate with 0 critical safety/curriculum failures.
3. **Independent Safety Moderation (`omni-moderation-latest`):** Free OpenAI Moderations endpoint paired with Studdzi's server-side 9-stage deterministic rules (neither alone constitutes production child safety).
4. **High-Reasoning Escalation (`gpt-6-astra`):** Reserve strictly for complex University STEM verification or offline educator-reviewed rubric benchmarking where its 5x–100x cost premium is justified.
