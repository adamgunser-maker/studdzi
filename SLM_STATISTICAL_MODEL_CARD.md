# Model Card: `slm-statistical-prototype-0.5.0`

- **Model Name & Version:** Studdzi Experimental Statistical Learning Model (`slm-statistical-prototype-0.5.0`)
- **Artifact SHA-256:** `c51ad6608eb8dd669abc96a0a5db3bed01d36b2b4dafe74dec5e03f04ca93db3`
- **Training Data:** Exclusively synthetic (`isTrainedExclusivelySynthetic: true`, 0 real students).
- **Deployment Eligibility:** `SYNTHETIC_EXPERIMENTAL_ONLY` — architecturally barred from active student tutoring (`SYNTHETIC_MODEL_DEPLOYMENT_BLOCKED`).
- **Held-Out Test Performance (Synthetic):**
  - Independent Understanding: Accuracy `64.89%`, Brier `0.2190`, Log-Loss `0.6288`, Calibration ECE `0.0306`
  - Delayed Retention: Accuracy `60.85%`, Brier `0.2319`, Log-Loss `0.6559`, Calibration ECE `0.0334`
- **Distribution-Shift Performance (Synthetic):** Accuracy drops to `54.60%`, Brier `0.2480`, Calibration ECE degrades to `0.0977` — demonstrating why uncertainty-aware abstention and fallback to deterministic `slm-adaptive-deterministic-0.4.0` are mandatory.
- **Causal Disclaimer:** Outputs are predictive correlational estimates on synthetic data, NEVER causal estimates of teaching effectiveness.
