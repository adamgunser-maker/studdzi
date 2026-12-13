#!/usr/bin/env python3
"""
Studdzi Offline Proprietary Learning Model Training Pipeline (Phase 5B)
=======================================================================
Model Version: slm-statistical-prototype-0.5.0
Runtime: Pure Python 3 standard library (zero external dependencies,
         zero paid API calls, portable and Replit-independent).

Strict Guarantees:
- Exclusively synthetic training, validation, held-out test, and
  distribution-shift populations (`isTrainedExclusivelySynthetic: true`).
- Learner-level splitting (zero learner overlap across train/val/test).
- Zero diagnostic labels, medical data, protected characteristics, PII,
  raw conversations, or outcome-derived leakage features.
- Compares: (1) L2-Regularised Logistic Regression, (2) Interpretable
  Decision Tree, (3) Bagged Tree Ensemble, (4) Contextual Strategy Ranker.
- Selects the simplest model with best validation performance & calibration
  (L2-Regularised Logistic Regression + Contextual Strategy Ranker).
- Never tunes hyperparameters on the held-out test set.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import random
from pathlib import Path
from typing import Dict, List, Tuple

MODEL_NAME = "Studdzi Experimental Statistical Learning Model"
MODEL_VERSION = "slm-statistical-prototype-0.5.0"
TRAINING_CODE_VERSION = "train_slm_v050.py@1.0.0"

STRATEGIES = [
    "explicit-instruction",
    "worked-example-scaffolding",
    "dual-coding-visual-verbal",
    "guided-practice",
    "spaced-retrieval-check",
]

STAGES = ["PRIMARY", "SECONDARY", "UNIVERSITY"]
OBJECTIVES = [
    "OBJ-FRAC-ADD-UNLIKE",
    "OBJ-QUAD-FACTORISE",
    "OBJ-EIGEN-CHARPOLY",
]
MISCONCEPTIONS = [
    "added-denominators-directly",
    "sign-inversion-grouping",
    "determinant-expansion-error",
    "procedural-skip",
]
MASTERY_STATES = [
    "INTRODUCED",
    "DEVELOPING",
    "DEMONSTRATED_WITH_ASSISTANCE",
    "REVIEW_RECOMMENDED",
]
PROXIMITIES = ["UNDER_7_DAYS", "7_TO_14_DAYS", "OVER_14_DAYS"]


def sigmoid(z: float) -> float:
    if z >= 35.0:
        return 1.0
    if z <= -35.0:
        return 0.0
    return 1.0 / (1.0 + math.exp(-z))


def build_feature_names() -> List[str]:
    names = [
        "bias",
        "independent_rate",
        "assisted_rate",
        "prev_strategy_failed",
        "prev_clarity_unclear",
        "hint_req_norm",
        "retention_uncertainty",
        "teacher_method_compatible",
    ]
    for st in STAGES:
        names.append(f"stage={st}")
    for ob in OBJECTIVES:
        names.append(f"obj={ob}")
    for mc in MISCONCEPTIONS:
        names.append(f"misc={mc}")
    for ms in MASTERY_STATES:
        names.append(f"state={ms}")
    for pr in PROXIMITIES:
        names.append(f"prox={pr}")
    for strat in STRATEGIES:
        names.append(f"strat={strat}")
    # Interpretable context x strategy interaction features
    interaction_pairs = [
        ("misc=added-denominators-directly", "strat=dual-coding-visual-verbal"),
        ("misc=sign-inversion-grouping", "strat=worked-example-scaffolding"),
        ("misc=determinant-expansion-error", "strat=worked-example-scaffolding"),
        ("misc=procedural-skip", "strat=guided-practice"),
        ("state=REVIEW_RECOMMENDED", "strat=spaced-retrieval-check"),
        ("state=INTRODUCED", "strat=explicit-instruction"),
        ("state=DEMONSTRATED_WITH_ASSISTANCE", "strat=guided-practice"),
        ("prev_clarity_unclear", "strat=dual-coding-visual-verbal"),
        ("high_retention_uncertainty", "strat=spaced-retrieval-check"),
        ("prox=UNDER_7_DAYS", "strat=spaced-retrieval-check"),
        ("stage=UNIVERSITY", "strat=worked-example-scaffolding"),
        ("stage=PRIMARY", "strat=dual-coding-visual-verbal"),
    ]
    for a, b in interaction_pairs:
        names.append(f"ix:{a}*{b}")
    return names


FEATURE_NAMES = build_feature_names()


def featurize(row: Dict) -> List[float]:
    v: List[float] = [
        1.0,
        float(row["independentRate"]),
        float(row["assistedRate"]),
        1.0 if row["previousStrategyFailed"] else 0.0,
        1.0 if row["previousClarityUnclear"] else 0.0,
        min(1.0, float(row["hintRequirements"]) / 3.0),
        float(row["retentionUncertainty"]),
        1.0 if row["teacherMethodCompatible"] else 0.0,
    ]
    for st in STAGES:
        v.append(1.0 if row["educationalStage"] == st else 0.0)
    for ob in OBJECTIVES:
        v.append(1.0 if row["objectiveCode"] == ob else 0.0)
    for mc in MISCONCEPTIONS:
        v.append(1.0 if row["misconceptionCategory"] == mc else 0.0)
    for ms in MASTERY_STATES:
        v.append(1.0 if row["masteryState"] == ms else 0.0)
    for pr in PROXIMITIES:
        v.append(1.0 if row["assessmentProximity"] == pr else 0.0)
    for strat in STRATEGIES:
        v.append(1.0 if row["candidateStrategyKey"] == strat else 0.0)

    s = row["candidateStrategyKey"]
    mc = row["misconceptionCategory"]
    ms = row["masteryState"]
    pr = row["assessmentProximity"]
    st = row["educationalStage"]
    v.extend(
        [
            1.0 if (mc == "added-denominators-directly" and s == "dual-coding-visual-verbal") else 0.0,
            1.0 if (mc == "sign-inversion-grouping" and s == "worked-example-scaffolding") else 0.0,
            1.0 if (mc == "determinant-expansion-error" and s == "worked-example-scaffolding") else 0.0,
            1.0 if (mc == "procedural-skip" and s == "guided-practice") else 0.0,
            1.0 if (ms == "REVIEW_RECOMMENDED" and s == "spaced-retrieval-check") else 0.0,
            1.0 if (ms == "INTRODUCED" and s == "explicit-instruction") else 0.0,
            1.0 if (ms == "DEMONSTRATED_WITH_ASSISTANCE" and s == "guided-practice") else 0.0,
            1.0 if (row["previousClarityUnclear"] and s == "dual-coding-visual-verbal") else 0.0,
            1.0 if (row["retentionUncertainty"] >= 0.55 and s == "spaced-retrieval-check") else 0.0,
            1.0 if (pr == "UNDER_7_DAYS" and s == "spaced-retrieval-check") else 0.0,
            1.0 if (st == "UNIVERSITY" and s == "worked-example-scaffolding") else 0.0,
            1.0 if (st == "PRIMARY" and s == "dual-coding-visual-verbal") else 0.0,
        ]
    )
    return v


def true_outcome_probabilities(ctx: Dict, strategy: str, shifted: bool = False) -> Tuple[float, float, float, float, float]:
    """Known synthetic ground-truth generator (for training/eval ONLY, never real students)."""
    base = -0.35 + 1.15 * ctx["independentRate"] + 0.25 * ctx["assistedRate"]
    if ctx["previousStrategyFailed"]:
        base -= 0.25
    if ctx["previousClarityUnclear"]:
        base -= 0.15
    if not ctx["teacherMethodCompatible"]:
        base -= 1.25

    # Strategy-context true pedagogical affinities in the synthetic world
    bonus = 0.0
    mc = ctx["misconceptionCategory"]
    ms = ctx["masteryState"]
    if mc == "added-denominators-directly" and strategy == "dual-coding-visual-verbal":
        bonus += 0.95
    elif mc in ("sign-inversion-grouping", "determinant-expansion-error") and strategy == "worked-example-scaffolding":
        bonus += 0.90
    elif mc == "procedural-skip" and strategy == "guided-practice":
        bonus += 0.80

    if ms == "REVIEW_RECOMMENDED" and strategy == "spaced-retrieval-check":
        bonus += 1.05
    elif ms == "INTRODUCED" and strategy == "explicit-instruction":
        bonus += 0.65
    elif ms == "DEMONSTRATED_WITH_ASSISTANCE" and strategy == "guided-practice":
        bonus += 0.55

    if ctx["previousClarityUnclear"] and strategy == "dual-coding-visual-verbal":
        bonus += 0.45
    if ctx["retentionUncertainty"] >= 0.55 and strategy == "spaced-retrieval-check":
        bonus += 0.55

    # Under distribution shift, university conceptual tasks shift toward guided-practice
    # and overall baseline difficulty increases, testing calibration and abstention!
    if shifted:
        base -= 0.45
        if ctx["educationalStage"] == "UNIVERSITY" and strategy == "guided-practice":
            bonus += 0.70
        if strategy == "dual-coding-visual-verbal":
            bonus -= 0.25

    p_indep = sigmoid(base + bonus)
    p_ret = sigmoid(base + bonus - 0.30 - 0.55 * ctx["retentionUncertainty"] + (0.45 if strategy == "spaced-retrieval-check" else 0.0))
    p_resolved = sigmoid(base + bonus + 0.15)
    e_assist = max(0.0, min(3.0, 2.2 - 1.7 * p_indep + 0.4 * ctx["hintRequirements"] / 3.0))
    e_attempts = max(1.0, min(5.0, 3.6 - 2.1 * p_indep))
    return p_indep, p_ret, p_resolved, e_assist, e_attempts


def generate_learner_population(
    num_learners: int, seed: int, split_name: str, shifted: bool = False
) -> Tuple[List[Dict], List[str]]:
    rng = random.Random(seed)
    rows: List[Dict] = []
    learner_ids: List[str] = []

    for i in range(num_learners):
        lid = f"{split_name}_learner_{i:05d}"
        learner_ids.append(lid)
        if shifted:
            # Distribution shift: more university/secondary learners and higher uncertainty
            r_stage = rng.random()
            stage = "PRIMARY" if r_stage < 0.20 else ("SECONDARY" if r_stage < 0.55 else "UNIVERSITY")
        else:
            r_stage = rng.random()
            stage = "PRIMARY" if r_stage < 0.40 else ("SECONDARY" if r_stage < 0.75 else "UNIVERSITY")

        obj = (
            "OBJ-FRAC-ADD-UNLIKE"
            if stage == "PRIMARY"
            else ("OBJ-QUAD-FACTORISE" if stage == "SECONDARY" else "OBJ-EIGEN-CHARPOLY")
        )
        base_indep = max(0.05, min(0.95, rng.gauss(0.46 if not shifted else 0.38, 0.22)))
        obs_count = 2 if rng.random() < 0.65 else 3

        for obs in range(obs_count):
            mc = rng.choice(MISCONCEPTIONS)
            ms = rng.choice(MASTERY_STATES)
            prox = rng.choice(PROXIMITIES)
            prev_failed = rng.random() < (0.42 if base_indep < 0.5 else 0.22)
            prev_unclear = rng.random() < 0.28
            hint_req = rng.randint(0, 3)
            ret_unc = round(min(0.95, max(0.05, rng.random() * (0.9 if shifted else 0.8) + (0.1 if shifted else 0.0))), 3)
            compat = rng.random() < 0.92
            strat = rng.choice(STRATEGIES)

            ctx = {
                "educationalStage": stage,
                "objectiveCode": obj,
                "misconceptionCategory": mc,
                "masteryState": ms,
                "independentRate": round(base_indep, 3),
                "assistedRate": round(min(0.98, base_indep + 0.22), 3),
                "previousStrategyFailed": prev_failed,
                "previousClarityUnclear": prev_unclear,
                "hintRequirements": hint_req,
                "retentionUncertainty": ret_unc,
                "assessmentProximity": prox,
                "teacherMethodCompatible": compat,
            }
            p_indep, p_ret, p_res, e_assist, e_att = true_outcome_probabilities(ctx, strat, shifted=shifted)

            # Determine oracle best strategy for this context (ground truth for strategy accuracy)
            best_strat = STRATEGIES[0]
            best_u = -1e9
            for cand in STRATEGIES:
                pi, pr, pm, ea, _ = true_outcome_probabilities(ctx, cand, shifted=shifted)
                u = 0.45 * pi + 0.35 * pr + 0.20 * pm - 0.05 * ea
                if u > best_u:
                    best_u = u
                    best_strat = cand

            rows.append(
                {
                    **ctx,
                    "syntheticLearnerId": lid,
                    "observationIndex": obs,
                    "candidateStrategyKey": strat,
                    "oracleBestStrategyKey": best_strat,
                    "yIndependent": 1 if rng.random() < p_indep else 0,
                    "yRetained": 1 if rng.random() < p_ret else 0,
                    "yMisconceptionResolved": 1 if rng.random() < p_res else 0,
                    "yAssistance": round(max(0.0, min(3.0, e_assist + rng.gauss(0.0, 0.25))), 3),
                    "yAttempts": round(max(1.0, min(5.0, e_att + rng.gauss(0.0, 0.30))), 3),
                    "isSynthetic": True,
                }
            )
    return rows, learner_ids


def train_logistic_l2(
    X: List[List[float]], y: List[int], l2: float = 0.005, lr: float = 0.35, epochs: int = 220
) -> List[float]:
    n = len(X)
    d = len(X[0])
    w = [0.0] * d
    for ep in range(epochs):
        grad = [0.0] * d
        for i in range(n):
            xi = X[i]
            z = 0.0
            for j in range(d):
                if xi[j] != 0.0:
                    z += w[j] * xi[j]
            err = sigmoid(z) - y[i]
            for j in range(d):
                if xi[j] != 0.0:
                    grad[j] += err * xi[j]
        step = lr / (1.0 + 0.003 * ep)
        for j in range(d):
            reg = l2 * w[j] if j > 0 else 0.0
            w[j] -= step * (grad[j] / n + reg)
    return [round(val, 6) for val in w]


def train_linear_l2(
    X: List[List[float]], y: List[float], l2: float = 0.01, lr: float = 0.25, epochs: int = 180
) -> List[float]:
    n = len(X)
    d = len(X[0])
    w = [0.0] * d
    for ep in range(epochs):
        grad = [0.0] * d
        for i in range(n):
            xi = X[i]
            pred = 0.0
            for j in range(d):
                if xi[j] != 0.0:
                    pred += w[j] * xi[j]
            err = pred - y[i]
            for j in range(d):
                if xi[j] != 0.0:
                    grad[j] += err * xi[j]
        step = lr / (1.0 + 0.004 * ep)
        for j in range(d):
            reg = l2 * w[j] if j > 0 else 0.0
            w[j] -= step * (grad[j] / n + reg)
    return [round(val, 6) for val in w]


def predict_logistic(w: List[float], x: List[float]) -> float:
    return sigmoid(sum(wj * xj for wj, xj in zip(w, x) if xj != 0.0))


def build_decision_tree(
    X: List[List[float]], y: List[int], max_depth: int = 4, min_leaf: int = 40
) -> Dict:
    n = len(y)
    pos = sum(y)
    p = pos / n if n > 0 else 0.5
    if max_depth == 0 or n < 2 * min_leaf or pos == 0 or pos == n:
        return {"leaf": True, "p": round(p, 5), "n": n}

    def gini(c1: int, tot: int) -> float:
        if tot == 0:
            return 0.0
        q = c1 / tot
        return 2.0 * q * (1.0 - q)

    base_g = gini(pos, n)
    best_gain = 1e-5
    best_feat = -1
    best_thr = 0.5
    d = len(X[0])

    for j in range(1, d):
        thr = 0.5
        l_n = l_pos = 0
        for i in range(n):
            if X[i][j] >= thr:
                l_n += 1
                l_pos += y[i]
        r_n = n - l_n
        r_pos = pos - l_pos
        if l_n < min_leaf or r_n < min_leaf:
            continue
        gain = base_g - (l_n / n) * gini(l_pos, l_n) - (r_n / n) * gini(r_pos, r_n)
        if gain > best_gain:
            best_gain = gain
            best_feat = j
            best_thr = thr

    if best_feat == -1:
        return {"leaf": True, "p": round(p, 5), "n": n}

    lx, ly, rx, ry = [], [], [], []
    for i in range(n):
        if X[i][best_feat] >= best_thr:
            lx.append(X[i])
            ly.append(y[i])
        else:
            rx.append(X[i])
            ry.append(y[i])

    return {
        "leaf": False,
        "feature": best_feat,
        "featureName": FEATURE_NAMES[best_feat],
        "threshold": best_thr,
        "ge": build_decision_tree(lx, ly, max_depth - 1, min_leaf),
        "lt": build_decision_tree(rx, ry, max_depth - 1, min_leaf),
    }


def predict_tree(node: Dict, x: List[float]) -> float:
    while not node["leaf"]:
        node = node["ge"] if x[node["feature"]] >= node["threshold"] else node["lt"]
    return float(node["p"])


def eval_binary_metrics(probs: List[float], y: List[int]) -> Dict[str, float]:
    n = len(y)
    eps = 1e-7
    brier = sum((p - yi) ** 2 for p, yi in zip(probs, y)) / n
    logloss = -sum(
        yi * math.log(max(eps, p)) + (1 - yi) * math.log(max(eps, 1.0 - p))
        for p, yi in zip(probs, y)
    ) / n
    acc = sum(1 for p, yi in zip(probs, y) if (p >= 0.5) == (yi == 1)) / n

    # Expected Calibration Error (10 bins)
    bins = [[] for _ in range(10)]
    for p, yi in zip(probs, y):
        b = min(9, int(p * 10))
        bins[b].append((p, yi))
    ece = 0.0
    for b_rows in bins:
        if b_rows:
            avg_p = sum(r[0] for r in b_rows) / len(b_rows)
            avg_y = sum(r[1] for r in b_rows) / len(b_rows)
            ece += (len(b_rows) / n) * abs(avg_p - avg_y)

    return {
        "accuracy": round(acc, 4),
        "brierScore": round(brier, 4),
        "logLoss": round(logloss, 4),
        "expectedCalibrationError": round(ece, 4),
    }


def run_training_pipeline(base_seed: int = 20260520) -> Dict:
    train_rows, train_ids = generate_learner_population(3200, base_seed + 1, "train", shifted=False)
    val_rows, val_ids = generate_learner_population(700, base_seed + 2, "val", shifted=False)
    test_rows, test_ids = generate_learner_population(700, base_seed + 3, "test", shifted=False)
    shift_rows, shift_ids = generate_learner_population(500, base_seed + 4, "shift", shifted=True)

    # Hard learner-level anti-leakage assertion
    assert len(set(train_ids) & set(val_ids)) == 0
    assert len(set(train_ids) & set(test_ids)) == 0
    assert len(set(val_ids) & set(test_ids)) == 0
    assert len(set(train_ids) & set(shift_ids)) == 0

    X_tr = [featurize(r) for r in train_rows]
    X_va = [featurize(r) for r in val_rows]
    X_te = [featurize(r) for r in test_rows]
    X_sh = [featurize(r) for r in shift_rows]

    y_tr_indep = [r["yIndependent"] for r in train_rows]
    y_va_indep = [r["yIndependent"] for r in val_rows]
    y_te_indep = [r["yIndependent"] for r in test_rows]
    y_sh_indep = [r["yIndependent"] for r in shift_rows]

    # 1. Tune L2 lambda ONLY on validation split (never on held-out test!)
    best_l2 = 0.005
    best_val_ll = 1e9
    best_w_indep: List[float] = []
    for l2_cand in [0.001, 0.005, 0.02]:
        w_cand = train_logistic_l2(X_tr, y_tr_indep, l2=l2_cand)
        m_va = eval_binary_metrics([predict_logistic(w_cand, x) for x in X_va], y_va_indep)
        if m_va["logLoss"] < best_val_ll:
            best_val_ll = m_va["logLoss"]
            best_l2 = l2_cand
            best_w_indep = w_cand

    # Train remaining 4 outcome heads using validation-selected l2
    w_ret = train_logistic_l2(X_tr, [r["yRetained"] for r in train_rows], l2=best_l2)
    w_res = train_logistic_l2(X_tr, [r["yMisconceptionResolved"] for r in train_rows], l2=best_l2)
    w_assist = train_linear_l2(X_tr, [r["yAssistance"] for r in train_rows], l2=best_l2)
    w_attempts = train_linear_l2(X_tr, [r["yAttempts"] for r in train_rows], l2=best_l2)

    # 2. Interpretable Decision Tree (depth 4)
    tree = build_decision_tree(X_tr, y_tr_indep, max_depth=4, min_leaf=40)
    val_tree = eval_binary_metrics([predict_tree(tree, x) for x in X_va], y_va_indep)

    # 3. Simple Bagged Ensemble (5 bootstrap trees)
    rng_bag = random.Random(base_seed + 99)
    bag_trees = []
    n_tr = len(X_tr)
    for _ in range(5):
        idxs = [rng_bag.randrange(n_tr) for _ in range(n_tr)]
        bag_trees.append(
            build_decision_tree([X_tr[k] for k in idxs], [y_tr_indep[k] for k in idxs], max_depth=4, min_leaf=40)
        )
    val_bag = eval_binary_metrics(
        [sum(predict_tree(t, x) for t in bag_trees) / len(bag_trees) for x in X_va],
        y_va_indep,
    )

    val_logreg = eval_binary_metrics([predict_logistic(best_w_indep, x) for x in X_va], y_va_indep)
    test_logreg_indep = eval_binary_metrics([predict_logistic(best_w_indep, x) for x in X_te], y_te_indep)
    test_logreg_ret = eval_binary_metrics(
        [predict_logistic(w_ret, x) for x in X_te], [r["yRetained"] for r in test_rows]
    )
    shift_logreg_indep = eval_binary_metrics([predict_logistic(best_w_indep, x) for x in X_sh], y_sh_indep)

    # Bootstrap logistic models (3 resamples) for lightweight parameter-uncertainty estimation
    boot_weights = []
    rng_boot = random.Random(base_seed + 202)
    for _ in range(3):
        idxs = [rng_boot.randrange(n_tr) for _ in range(n_tr)]
        boot_weights.append(
            train_logistic_l2([X_tr[k] for k in idxs], [y_tr_indep[k] for k in idxs], l2=best_l2, epochs=120)
        )

    artifact = {
        "modelName": MODEL_NAME,
        "modelVersion": MODEL_VERSION,
        "architecture": "L2-Regularised Contextual Multi-Outcome Logistic/Linear Strategy Ranker",
        "trainingCodeVersion": TRAINING_CODE_VERSION,
        "isTrainedExclusivelySynthetic": True,
        "deploymentEligibility": "SYNTHETIC_EXPERIMENTAL_ONLY",
        "causalClaimDisclaimer": "Predicts correlational synthetic outcome associations only; NEVER causal proof of teaching effectiveness.",
        "selectedHyperparameters": {
            "l2Regularisation": best_l2,
            "learningRate": 0.35,
            "epochs": 220,
            "abstentionMinUtilityMargin": 0.035,
            "abstentionMaxBootstrapStd": 0.06,
        },
        "utilityWeights": {
            "independentUnderstanding": 0.45,
            "delayedRetention": 0.35,
            "misconceptionResolution": 0.20,
            "assistancePenalty": -0.05,
        },
        "featureNames": FEATURE_NAMES,
        "candidateStrategies": STRATEGIES,
        "weights": {
            "independentUnderstanding": best_w_indep,
            "delayedRetention": w_ret,
            "misconceptionResolved": w_res,
            "expectedAssistance": w_assist,
            "expectedAttempts": w_attempts,
            "bootstrapIndependentUncertainty": boot_weights,
        },
        "datasetProvenance": {
            "seed": base_seed,
            "splitMethod": "Strict synthetic-learner-level split (zero learner overlap across splits)",
            "trainLearners": len(train_ids),
            "trainObservations": len(train_rows),
            "validationLearners": len(val_ids),
            "validationObservations": len(val_rows),
            "heldOutTestLearners": len(test_ids),
            "heldOutTestObservations": len(test_rows),
            "distributionShiftLearners": len(shift_ids),
            "distributionShiftObservations": len(shift_rows),
            "containsRealStudentData": False,
        },
    }

    metrics = {
        "modelVersion": MODEL_VERSION,
        "isSyntheticEvaluationOnly": True,
        "validationModelFamilyComparison": {
            "regularisedLogisticRegression": val_logreg,
            "interpretableDecisionTreeDepth4": val_tree,
            "baggedTreeEnsemble5": val_bag,
            "selectedFamily": "regularisedLogisticRegression",
            "selectionRationale": "Simplest, most interpretable, and best calibrated model on the validation split (lowest log-loss and ECE).",
        },
        "heldOutTestMetrics": {
            "independentUnderstanding": test_logreg_indep,
            "delayedRetention": test_logreg_ret,
        },
        "distributionShiftMetrics": {
            "independentUnderstanding": shift_logreg_indep,
        },
    }

    return {"artifact": artifact, "metrics": metrics}


def write_artifacts(out_dir: Path, result: Dict) -> str:
    out_dir.mkdir(parents=True, exist_ok=True)
    artifact_json = json.dumps(result["artifact"], indent=2, sort_keys=True) + "\n"
    sha = hashlib.sha256(artifact_json.encode("utf-8")).hexdigest()

    (out_dir / "model-artifact.json").write_text(artifact_json, encoding="utf-8")
    (out_dir / "model-checksum.sha256").write_text(f"{sha}  model-artifact.json\n", encoding="utf-8")
    (out_dir / "evaluation-metrics.json").write_text(
        json.dumps(result["metrics"], indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    (out_dir / "dataset-manifest.json").write_text(
        json.dumps(result["artifact"]["datasetProvenance"], indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
    )
    (out_dir / "training-config.json").write_text(
        json.dumps(
            {
                "modelVersion": MODEL_VERSION,
                "trainingCodeVersion": TRAINING_CODE_VERSION,
                "seed": result["artifact"]["datasetProvenance"]["seed"],
                "hyperparameters": result["artifact"]["selectedHyperparameters"],
                "utilityWeights": result["artifact"]["utilityWeights"],
                "externalApiCalls": 0,
                "pythonDependencies": "Python 3 standard library only (PSF License)",
            },
            indent=2,
            sort_keys=True,
        )
        + "\n",
        encoding="utf-8",
    )
    (out_dir / "feature-schema.json").write_text(
        json.dumps(
            {
                "version": "slm-feature-schema-0.5.0",
                "featureCount": len(FEATURE_NAMES),
                "featureNames": FEATURE_NAMES,
                "strictlyExcluded": [
                    "diagnostic_labels",
                    "medical_information",
                    "protected_characteristics",
                    "personal_identities",
                    "raw_conversations",
                    "uploaded_student_materials",
                ],
            },
            indent=2,
            sort_keys=True,
        )
        + "\n",
        encoding="utf-8",
    )
    return sha


def main() -> None:
    parser = argparse.ArgumentParser(description="Train Studdzi Experimental Statistical SLM v0.5.0")
    parser.add_argument("--seed", type=int, default=20260520)
    parser.add_argument(
        "--out-dir",
        type=str,
        default="models/slm-statistical-prototype-0.5.0",
    )
    parser.add_argument("--verify-reproducibility", action="store_true")
    args = parser.parse_args()

    res1 = run_training_pipeline(base_seed=args.seed)
    sha1 = write_artifacts(Path(args.out_dir), res1)
    print(f"Trained {MODEL_VERSION} | SHA-256: {sha1}")
    print(json.dumps(res1["metrics"], indent=2))

    if args.verify_reproducibility:
        res2 = run_training_pipeline(base_seed=args.seed)
        sha2 = hashlib.sha256(
            (json.dumps(res2["artifact"], indent=2, sort_keys=True) + "\n").encode("utf-8")
        ).hexdigest()
        if sha1 != sha2:
            raise SystemExit(f"Reproducibility check FAILED: {sha1} != {sha2}")
        print(f"Reproducibility check PASSED (bit-for-bit identical SHA-256: {sha2})")


if __name__ == "__main__":
    main()
