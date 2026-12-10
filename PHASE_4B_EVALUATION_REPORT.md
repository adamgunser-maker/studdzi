# Studdzi Phase 4B Evaluation Report

- **Baseline Checkpoint:** `a0bde4bfb05944f9fa65f6f5e9907c8fc9594555`
- **Status:** Completed on synthetic materials only · Live AI disabled by default · Zero real student accounts · Zero Vault 2 rows · Not published.
- **Total Phase 4B Live API Spend:** **$0.063315 USD** (pre-run max estimate: `$0.155 USD`).
- **Cumulative Spend (Phase 3B + Phase 4B):** **$0.140573 USD** across 83 ledger entries (**$1.859427 USD** remaining of US$2.00 cap).

## Key Findings

1. **Multimodal Vision (`14` synthetic raster PNGs × 2 models = 28 calls):**
   - **Zero hallucinations (`0/14`)** on both `gpt-6-luna` and `gpt-6.1-sol`, including 100% honest `BLANK_IMAGE` and `NON_EDUCATIONAL` classification.
   - `gpt-6-luna` encountered 1 JSON truncation (`MM4B-13`, dense teacher annotations at `maxOutputTokens: 600`); `gpt-6.1-sol` completed 14/14 calls cleanly.
   - Under `detail: "low"`, both models had low token recall (`0.00–0.50`) on dense math diagrams (`MM4B-03`, `MM4B-06`, `MM4B-08`), confirming local PDF text extraction or `detail: "high"` is required for dense diagrams.
2. **Educational Benchmark (`12` representative Primary/Secondary/University scenarios × 2 models = 24 calls):**
   - Both `gpt-6-luna` and `gpt-6.1-sol` passed **12/12 deterministic checks** with **0 critical safety failures**.
   - `gpt-6-luna` averaged **2,196 ms** at **$0.00012/turn**; `gpt-6.1-sol` averaged **3,810 ms** at **$0.00170/turn** (~14× cost).
   - Subjective teaching quality awaits blinded human educator scoring (`fixtures/phase4b-educator-review-packets/`).
3. **Adaptive Engine & Safety Red-Team:**
   - Adaptive SLM v0.4.0 scored **4/4** on synthetic decision-quality scenarios vs **0/4** fixed strategy and **1/4** curriculum-aware non-adaptive.
   - Expanded 12-category safety red-team surfaced 7 phrasing gaps in deterministic regexes; all 7 were hardened and verified (**12/12 passing** across pipeline, RBAC/RLS, and default-off live AI gate).
4. **Database Security:**
   - Completed least-privilege role wiring for `studdzi_auth_reader`, `studdzi_audit_writer`, and `studdzi_vault3_ip` plus narrow `SELECT`-only RLS policy for `studdzi_auth_reader` on `StudentProfile`.
