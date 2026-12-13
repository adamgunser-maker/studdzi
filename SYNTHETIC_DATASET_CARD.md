# Studdzi Synthetic Dataset Card (`slm-statistical-prototype-0.5.0`)

- **Provenance:** 100% synthetic cohorts generated deterministically by `training/train_slm_v050.py` (`seed = 20260520`). Contains **zero real student data**.
- **Strict Learner-Level Splits (0 Overlapping Learner IDs Verified by Assertion):**
  - **Training:** `3,200` synthetic learners (`7,540+` sequential observations)
  - **Validation (hyperparameter & model-family selection only):** `700` synthetic learners
  - **Held-Out Test (never used for tuning):** `700` synthetic learners
  - **Independent Distribution-Shift Test:** `500` synthetic learners (heavier Secondary/University mix, higher retention uncertainty, shifted difficulty)
- **Leakage Prevention:** Learner-level splits, zero outcome-derived input features, zero future information, existing Phase 4B educational benchmark suite preserved separately.
- **Limitations:** Synthetic outcome probabilities encode designed pedagogical affinities and cannot establish real-world student learning efficacy.
