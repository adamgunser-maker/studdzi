# Studdzi Offline Model Training Pipeline (`training/train_slm_v050.py`)

- **Portability & Zero External Dependencies:** Implemented in pure Python 3 standard library (`math`, `random`, `json`, `hashlib`, `pathlib`, `argparse`, PSF License) — zero external AI API calls, zero pip dependencies, Replit-independent, and verified directly in GitHub Actions CI (`python3 training/train_slm_v050.py --verify-reproducibility`).
- **Reproducibility:** Deterministic seed `20260520` produces bit-for-bit identical artifact SHA-256 `c51ad6608eb8dd669abc96a0a5db3bed01d36b2b4dafe74dec5e03f04ca93db3`.
- **Model Family Comparison (Validation Split Only — Never Tuned on Held-Out Test):**
  - Regularised Logistic Regression (L2 selected on validation): Log-Loss `0.6317`, Brier `0.2205`, Accuracy `0.6461`, ECE `0.0372` (**selected: simplest, most interpretable, lowest log-loss/Brier**).
  - Interpretable Decision Tree (depth 4): Log-Loss `0.6445`, Brier `0.2263`, Accuracy `0.6419`, ECE `0.0221`.
  - Bagged Tree Ensemble (5 bootstrap trees): Log-Loss `0.6406`, Brier `0.2246`, Accuracy `0.6425`, ECE `0.0312`.
- **Artifacts Produced in `models/slm-statistical-prototype-0.5.0/`:** `dataset-manifest.json`, `training-config.json`, `feature-schema.json`, `model-artifact.json`, `evaluation-metrics.json`, `model-checksum.sha256`.
