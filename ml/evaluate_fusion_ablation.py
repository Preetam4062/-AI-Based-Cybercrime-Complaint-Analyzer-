
"""
CyberSense - Risk-Fusion Ablation Experiment v0.1

Uses the already-created held-out synthetic pilot rankings.
Does not retrain a model or overwrite previous experiment files.

The results are for synthetic workflow evaluation only.
"""

import json
import math
from pathlib import Path

import numpy as np
import pandas as pd

from sklearn.metrics import average_precision_score, roc_auc_score


# ============================================================
# SETTINGS
# ============================================================

DATA_DIR = Path("scenario_pilot_data")

INPUT_FILE = DATA_DIR / "synthetic_pilot_rankings.csv"
OUTPUT_CSV = DATA_DIR / "synthetic_pilot_ablation.csv"
OUTPUT_JSON = DATA_DIR / "synthetic_pilot_ablation_metrics.json"

TOP_FRACTION = 0.25
BOOTSTRAP_REPLICATES = 2000
RANDOM_STATE = 42

ML_WEIGHT = 0.40
CTI_WEIGHT = 0.20
ASSET_WEIGHT = 0.15


# ============================================================
# METRICS
# ============================================================

def calculate_metrics(labels, scores):
    """Calculate ranking metrics for a binary label vector."""

    labels = np.asarray(labels, dtype=int)
    scores = np.asarray(scores, dtype=float)

    if len(labels) == 0:
        raise ValueError("Evaluation labels are empty.")

    if len(np.unique(labels)) != 2:
        raise ValueError(
            "Both feedback classes must be present."
        )

    if not np.isfinite(scores).all():
        raise ValueError("Scores contain non-finite values.")

    k = max(1, math.ceil(len(labels) * TOP_FRACTION))

    order = np.argsort(-scores, kind="stable")
    top_indices = order[:k]

    total_positive = int(labels.sum())
    top_positive = int(labels[top_indices].sum())

    return {
        "average_precision": float(
            average_precision_score(labels, scores)
        ),
        "roc_auc": float(
            roc_auc_score(labels, scores)
        ),
        "precision_at_k": float(top_positive / k),
        "recall_at_k": (
            float(top_positive / total_positive)
            if total_positive > 0 else 0.0
        ),
        "top_k": int(k),
        "positive_feedback_in_top_k": top_positive,
        "total_positive_feedback": total_positive,
    }


# ============================================================
# BOOTSTRAP COMPARISON
# ============================================================

def bootstrap_differences(
    labels,
    baseline_scores,
    fusion_scores,
    replicates=BOOTSTRAP_REPLICATES,
    seed=RANDOM_STATE,
):
    """
    Paired bootstrap of the held-out synthetic cases.

    The intervals describe resampling variability in this specific
    synthetic sample. They do not establish real-world generalization.
    """

    labels = np.asarray(labels, dtype=int)
    baseline_scores = np.asarray(baseline_scores, dtype=float)
    fusion_scores = np.asarray(fusion_scores, dtype=float)

    rng = np.random.default_rng(seed)

    differences = {
        "average_precision": [],
        "roc_auc": [],
        "precision_at_k": [],
        "recall_at_k": [],
    }

    for _ in range(replicates):
        indices = rng.integers(
            0,
            len(labels),
            size=len(labels),
        )

        sampled_labels = labels[indices]

        # ROC-AUC is undefined for a single-class resample.
        if len(np.unique(sampled_labels)) < 2:
            continue

        baseline = calculate_metrics(
            sampled_labels,
            baseline_scores[indices],
        )

        fusion = calculate_metrics(
            sampled_labels,
            fusion_scores[indices],
        )

        for metric in differences:
            differences[metric].append(
                fusion[metric] - baseline[metric]
            )

    summary = {}

    for metric, values in differences.items():
        if not values:
            summary[metric] = {
                "valid_replicates": 0,
                "ci_95_low": None,
                "ci_95_high": None,
                "fraction_positive_differences": None,
            }
            continue

        values = np.asarray(values)

        summary[metric] = {
            "valid_replicates": int(len(values)),
            "ci_95_low": float(
                np.quantile(values, 0.025)
            ),
            "ci_95_high": float(
                np.quantile(values, 0.975)
            ),
            "fraction_positive_differences": float(
                np.mean(values > 0)
            ),
        }

    return summary


# ============================================================
# LOAD AND VALIDATE
# ============================================================

print("=" * 72)
print("CYBERSENSE - RISK-FUSION ABLATION EXPERIMENT")
print("=" * 72)

if not INPUT_FILE.exists():
    raise SystemExit(
        f"Missing input file: {INPUT_FILE}\n"
        "Run run_synthetic_pilot.py first."
    )

df = pd.read_csv(INPUT_FILE)

required = [
    "alert_id",
    "analyst_label",
    "ml_attack_probability",
    "context_cti_relevance",
    "criticality",
]

missing = sorted(set(required) - set(df.columns))

if missing:
    raise ValueError(f"Missing columns: {missing}")

if df["alert_id"].duplicated().any():
    raise ValueError("Duplicate alert IDs found.")

for column in [
    "analyst_label",
    "ml_attack_probability",
    "context_cti_relevance",
    "criticality",
]:
    df[column] = pd.to_numeric(
        df[column],
        errors="raise",
    )

if df[required[1:]].isna().any().any():
    raise ValueError("Missing or invalid numeric values were found.")

labels = df["analyst_label"].to_numpy(dtype=int)

if not set(np.unique(labels)).issubset({0, 1}):
    raise ValueError("Analyst labels must be binary 0 or 1.")

if len(np.unique(labels)) != 2:
    raise ValueError("Both analyst-label classes are required.")

for column in [
    "ml_attack_probability",
    "context_cti_relevance",
    "criticality",
]:
    if not df[column].between(0, 1).all():
        raise ValueError(f"{column} must be in [0, 1].")


# ============================================================
# CONSTRUCT ABLATION SCORES
# ============================================================

p = df["ml_attack_probability"].to_numpy()
cti = df["context_cti_relevance"].to_numpy()
asset = df["criticality"].to_numpy()

scores = {
    "A_ML_only": 100.0 * p,

    "B_ML_plus_CTI": 100.0 * (
        ML_WEIGHT * p + CTI_WEIGHT * cti
    ) / (ML_WEIGHT + CTI_WEIGHT),

    "C_ML_plus_asset": 100.0 * (
        ML_WEIGHT * p + ASSET_WEIGHT * asset
    ) / (ML_WEIGHT + ASSET_WEIGHT),

    "D_full_fusion": 100.0 * (
        ML_WEIGHT * p
        + CTI_WEIGHT * cti
        + ASSET_WEIGHT * asset
    ) / (ML_WEIGHT + CTI_WEIGHT + ASSET_WEIGHT),
}

# Preserve all original inputs and add the new scores and rankings.
for name, values in scores.items():
    df[f"{name}_score"] = values
    df[f"{name}_rank"] = (
        pd.Series(values)
        .rank(method="min", ascending=False)
        .astype(int)
        .to_numpy()
    )


# ============================================================
# EVALUATE EACH RANKING
# ============================================================

print("\nEvaluation records:", len(df))
print("Positive feedback labels:", int(labels.sum()))
print("Negative feedback labels:", int((labels == 0).sum()))
print("Top fraction:", f"{TOP_FRACTION:.0%}")

metrics_by_method = {}

for name, values in scores.items():
    metrics_by_method[name] = calculate_metrics(
        labels,
        values,
    )

print("\n" + "=" * 72)
print("ABLATION RESULTS")
print("=" * 72)

for name, metrics in metrics_by_method.items():
    print(f"\n{name}")

    for metric, value in metrics.items():
        print(f"  {metric}: {value}")

baseline = metrics_by_method["A_ML_only"]

print("\n" + "=" * 72)
print("DIFFERENCE FROM ML-ONLY BASELINE")
print("=" * 72)

differences = {}

for name, metrics in metrics_by_method.items():
    if name == "A_ML_only":
        continue

    differences[name] = {}

    print(f"\n{name} minus A_ML_only")

    for metric in [
        "average_precision",
        "roc_auc",
        "precision_at_k",
        "recall_at_k",
    ]:
        delta = metrics[metric] - baseline[metric]
        differences[name][metric] = float(delta)
        print(f"  {metric}: {delta:+.6f}")


# ============================================================
# BOOTSTRAP FULL FUSION VS ML-ONLY
# ============================================================

print("\n" + "=" * 72)
print("EXPLORATORY PAIRED BOOTSTRAP")
print("=" * 72)

bootstrap = bootstrap_differences(
    labels=labels,
    baseline_scores=scores["A_ML_only"],
    fusion_scores=scores["D_full_fusion"],
)

for metric, summary in bootstrap.items():
    print(f"\n{metric}")

    for name, value in summary.items():
        print(f"  {name}: {value}")


# ============================================================
# SAVE OUTPUTS
# ============================================================

df.to_csv(OUTPUT_CSV, index=False)

report = {
    "experiment": "synthetic_risk_fusion_ablation_v0.1",
    "synthetic_data_only": True,
    "feedback_is_independent_ground_truth": False,
    "cvss_context_available": False,
    "fixed_provisional_weights": {
        "ml_detection": ML_WEIGHT,
        "cti_relevance": CTI_WEIGHT,
        "asset_criticality": ASSET_WEIGHT,
    },
    "methods": metrics_by_method,
    "differences_from_ml_only": differences,
    "bootstrap_full_fusion_vs_ml_only": bootstrap,
    "bootstrap_replicates_requested": BOOTSTRAP_REPLICATES,
    "bootstrap_intervals_are_real_world_evidence": False,
}

with open(
    OUTPUT_JSON,
    "w",
    encoding="utf-8",
) as file:
    json.dump(report, file, indent=2)

print("\nSaved results:")
print("  Rankings:", OUTPUT_CSV)
print("  Metrics:", OUTPUT_JSON)

print("\nIMPORTANT:")
print("- These are synthetic-pilot comparisons only.")
print("- Labels are derived from a synthetic data-generation process.")
print("- Bootstrap intervals describe this pilot sample, not real-world data.")
print("- No empirical claim about production SOC performance is justified.")

print("\nAblation experiment completed.")