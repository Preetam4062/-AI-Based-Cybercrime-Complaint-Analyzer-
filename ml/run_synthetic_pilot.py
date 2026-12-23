
"""
CyberSense - Synthetic Risk-Fusion Pilot v0.2

Purpose:
Compare an alert-only Random Forest ranking with a provisional
risk-fusion ranking on held-out synthetic analyst-feedback cases.

IMPORTANT:
- The dataset is synthetic.
- Analyst feedback is not independent ground truth.
- CVSS context is unavailable for these alert records.
- This is a software/methodology pilot, not real-world validation.
- Existing CyberSense models and source datasets are not modified.
"""

import json
import math
from pathlib import Path

import numpy as np
import pandas as pd

from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import average_precision_score, roc_auc_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder


# ============================================================
# SETTINGS
# ============================================================

DATA_DIR = Path("scenario_pilot_data")
OUTPUT_SCORES = DATA_DIR / "synthetic_pilot_rankings.csv"
OUTPUT_METRICS = DATA_DIR / "synthetic_pilot_metrics.json"

RANDOM_STATE = 42
TOP_FRACTION = 0.25

# Provisional weights from the prototype.
# CVSS is unavailable, so these available weights are normalized.
ML_WEIGHT = 0.40
CTI_WEIGHT = 0.20
ASSET_WEIGHT = 0.15
AVAILABLE_WEIGHT = ML_WEIGHT + CTI_WEIGHT + ASSET_WEIGHT

CATEGORICAL_FEATURES = [
    "source",
    "alert_type",
    "severity",
]

NUMERIC_FEATURES = [
    "off_hours",
    "auth_failures",
    "process_anomaly_score",
    "network_volume_mb",
]

DETECTION_FEATURES = CATEGORICAL_FEATURES + NUMERIC_FEATURES


# ============================================================
# HELPERS
# ============================================================

def require_columns(df, required, name):
    missing = sorted(set(required) - set(df.columns))

    if missing:
        raise ValueError(
            f"{name} is missing required columns: {missing}"
        )


def ranking_metrics(labels, scores, top_fraction=TOP_FRACTION):
    """Calculate ranking metrics for binary synthetic feedback."""

    labels = np.asarray(labels, dtype=int)
    scores = np.asarray(scores, dtype=float)

    if len(labels) == 0:
        raise ValueError("The evaluation set is empty.")

    if len(np.unique(labels)) != 2:
        raise ValueError(
            "Evaluation labels must contain both 0 and 1."
        )

    if not np.isfinite(scores).all():
        raise ValueError("Ranking scores contain invalid values.")

    k = max(1, math.ceil(len(labels) * top_fraction))
    order = np.argsort(-scores, kind="stable")
    top_indices = order[:k]

    total_positives = int(labels.sum())
    positives_in_top_k = int(labels[top_indices].sum())

    return {
        "average_precision": float(
            average_precision_score(labels, scores)
        ),
        "roc_auc": float(
            roc_auc_score(labels, scores)
        ),
        "top_k": int(k),
        "top_k_fraction": float(top_fraction),
        "precision_at_k": float(positives_in_top_k / k),
        "recall_at_k": (
            float(positives_in_top_k / total_positives)
            if total_positives
            else 0.0
        ),
        "positive_feedback_in_top_k": positives_in_top_k,
        "total_positive_feedback": total_positives,
    }


# ============================================================
# 1. LOAD DATA
# ============================================================

print("=" * 72)
print("CYBERSENSE - SYNTHETIC RISK-FUSION PILOT v0.2")
print("=" * 72)

alerts = pd.read_csv(DATA_DIR / "soc_alerts.csv")
assets = pd.read_csv(DATA_DIR / "assets.csv")
cti = pd.read_csv(DATA_DIR / "cti_indicators.csv")
feedback = pd.read_csv(DATA_DIR / "analyst_feedback.csv")

require_columns(
    alerts,
    [
        "alert_id",
        "source",
        "alert_type",
        "severity",
        "asset_id",
        "off_hours",
        "auth_failures",
        "process_anomaly_score",
        "network_volume_mb",
        "matched_ioc",
        "true_positive",
    ],
    "soc_alerts.csv",
)

require_columns(
    assets,
    ["asset_id", "criticality"],
    "assets.csv",
)

require_columns(
    cti,
    ["ioc_value", "relevance"],
    "cti_indicators.csv",
)

require_columns(
    feedback,
    ["alert_id", "analyst_label", "analyst_decision"],
    "analyst_feedback.csv",
)

print("\nLoaded records:")
print("Alerts:", len(alerts))
print("Assets:", len(assets))
print("CTI rows:", len(cti))
print("Feedback records:", len(feedback))


# ============================================================
# 2. VALIDATE IDENTIFIERS
# ============================================================

if alerts["alert_id"].isna().any() or alerts["alert_id"].duplicated().any():
    raise ValueError("Alert IDs must be present and unique.")

if assets["asset_id"].isna().any() or assets["asset_id"].duplicated().any():
    raise ValueError("Asset IDs must be present and unique.")

if feedback["alert_id"].isna().any() or feedback["alert_id"].duplicated().any():
    raise ValueError("Feedback alert IDs must be present and unique.")

if cti["ioc_value"].isna().any():
    raise ValueError("CTI contains missing IOC values.")

if not cti["relevance"].notna().all():
    raise ValueError("CTI contains missing relevance values.")

cti["relevance"] = pd.to_numeric(cti["relevance"], errors="raise")

if not cti["relevance"].between(0, 1).all():
    raise ValueError("CTI relevance must fall within [0, 1].")


# ============================================================
# 3. HANDLE DUPLICATE CTI VALUES
# ============================================================

# Duplicate IOC values are allowed in this input catalogue.
# The source generator looks up the first matching CTI row when
# generating each alert's original cti_relevance. Keeping the
# first occurrence here preserves that source-data convention.
#
# This is a deterministic data-handling rule, not a claim that
# the first CTI report is inherently more trustworthy.

duplicate_mask = cti["ioc_value"].duplicated(keep=False)
duplicate_rows = cti.loc[duplicate_mask]

duplicate_groups = int(
    duplicate_rows["ioc_value"].nunique()
)

conflicting_relevance_groups = int(
    duplicate_rows.groupby("ioc_value")["relevance"]
    .nunique()
    .gt(1)
    .sum()
)

print("\nCTI duplicate audit:")
print("Rows belonging to duplicate IOC groups:", len(duplicate_rows))
print("Duplicate IOC values:", duplicate_groups)
print(
    "Duplicate IOC groups with different relevance values:",
    conflicting_relevance_groups,
)

# Show a few examples for transparency.
if not duplicate_rows.empty:
    print("\nFirst duplicate IOC examples:")
    print(
        duplicate_rows[
            ["ioc_value", "relevance"]
        ].head(10).to_string(index=False)
    )

cti_lookup = (
    cti[["ioc_value", "relevance"]]
    .drop_duplicates(subset=["ioc_value"], keep="first")
    .rename(
        columns={
            "ioc_value": "_cti_ioc_value",
            "relevance": "_catalog_cti_relevance",
        }
    )
    .copy()
)

if cti_lookup["_cti_ioc_value"].duplicated().any():
    raise ValueError("CTI lookup is not unique after deduplication.")

print(
    "\nUnique IOC values available for matching:",
    len(cti_lookup),
)


# ============================================================
# 4. RESERVE FEEDBACK ALERTS FOR EVALUATION
# ============================================================

feedback_ids = set(feedback["alert_id"].astype(str))
all_alert_ids = set(alerts["alert_id"].astype(str))

unknown_feedback_ids = feedback_ids - all_alert_ids

if unknown_feedback_ids:
    raise ValueError(
        "Some feedback IDs do not match known alerts."
    )

train = alerts.loc[
    ~alerts["alert_id"].astype(str).isin(feedback_ids)
].copy()

if train.empty:
    raise ValueError("No training alerts remain.")

print("\nHeld-out design:")
print("Training alerts:", len(train))
print("Held-out feedback alerts:", len(feedback))

# The feedback alerts are excluded from training.
# Their synthetic analyst labels are used only for ranking evaluation.


# ============================================================
# 5. TRAIN ALERT-ONLY RANDOM FOREST
# ============================================================

print("\nTraining alert-only Random Forest...")

X_train = train[DETECTION_FEATURES].copy()
y_train = pd.to_numeric(
    train["true_positive"],
    errors="raise",
).astype(int)

if set(y_train.unique()) != {0, 1}:
    raise ValueError("Training target must contain labels 0 and 1.")

for column in CATEGORICAL_FEATURES:
    X_train[column] = (
        X_train[column]
        .fillna("unknown")
        .astype(str)
    )

for column in NUMERIC_FEATURES:
    X_train[column] = pd.to_numeric(
        X_train[column],
        errors="coerce",
    )

    if X_train[column].isna().any():
        X_train[column] = X_train[column].fillna(
            X_train[column].median()
        )

preprocessor = ColumnTransformer(
    transformers=[
        (
            "categorical",
            OneHotEncoder(handle_unknown="ignore"),
            CATEGORICAL_FEATURES,
        ),
        (
            "numeric",
            "passthrough",
            NUMERIC_FEATURES,
        ),
    ]
)

model = Pipeline(
    steps=[
        ("preprocessor", preprocessor),
        (
            "classifier",
            RandomForestClassifier(
                n_estimators=300,
                min_samples_leaf=4,
                random_state=RANDOM_STATE,
                n_jobs=-1,
            ),
        ),
    ]
)

model.fit(X_train, y_train)
print("Training completed.")


# ============================================================
# 6. PREPARE HELD-OUT FEEDBACK ALERTS
# ============================================================

print("\nPreparing held-out alerts...")

test = feedback.merge(
    alerts,
    on="alert_id",
    how="left",
    validate="one_to_one",
)

if test["asset_id"].isna().any():
    raise ValueError("Some held-out alerts have no asset ID.")

test = test.merge(
    assets[["asset_id", "criticality"]],
    on="asset_id",
    how="left",
    validate="many_to_one",
)

test["criticality"] = pd.to_numeric(
    test["criticality"],
    errors="coerce",
)

if test["criticality"].isna().any():
    raise ValueError("Some held-out alerts lack asset criticality.")

if not test["criticality"].between(0, 1).all():
    raise ValueError("Asset criticality must fall within [0, 1].")


# ============================================================
# 7. MATCH IOC VALUES TO THE DEDUPLICATED CTI CATALOGUE
# ============================================================

test["_matched_ioc_clean"] = (
    test["matched_ioc"]
    .fillna("")
    .astype(str)
    .str.strip()
)

test = test.merge(
    cti_lookup,
    left_on="_matched_ioc_clean",
    right_on="_cti_ioc_value",
    how="left",
    validate="many_to_one",
)

has_ioc = test["_matched_ioc_clean"].ne("")

unmatched_ioc = (
    has_ioc
    & test["_catalog_cti_relevance"].isna()
)

if unmatched_ioc.any():
    examples = (
        test.loc[unmatched_ioc, "_matched_ioc_clean"]
        .head(5)
        .tolist()
    )
    raise ValueError(
        "Non-empty matched_ioc values lack CTI records: "
        f"{examples}"
    )

# No IOC match means no CTI relevance contribution in this
# particular synthetic scoring baseline.
test["context_cti_relevance"] = (
    test["_catalog_cti_relevance"].fillna(0.0)
)

test["context_cti_relevance"] = pd.to_numeric(
    test["context_cti_relevance"],
    errors="raise",
)

if not test["context_cti_relevance"].between(0, 1).all():
    raise ValueError("CTI relevance must fall within [0, 1].")

print("Held-out alerts linked to known assets:", len(test))
print(
    "Held-out alerts with matched IOC:",
    int(has_ioc.sum()),
)


# ============================================================
# 8. COMPUTE BOTH RANKINGS
# ============================================================

print("\nScoring held-out alerts...")

X_test = test[DETECTION_FEATURES].copy()

for column in CATEGORICAL_FEATURES:
    X_test[column] = (
        X_test[column]
        .fillna("unknown")
        .astype(str)
    )

for column in NUMERIC_FEATURES:
    X_test[column] = pd.to_numeric(
        X_test[column],
        errors="coerce",
    )

    if X_test[column].isna().any():
        X_test[column] = X_test[column].fillna(
            X_train[column].median()
        )

classifier = model.named_steps["classifier"]
positive_index = list(classifier.classes_).index(1)

ml_probability = model.predict_proba(X_test)[:, positive_index]
test["ml_attack_probability"] = ml_probability

# Baseline: detection probability alone.
test["ml_only_score"] = 100.0 * test["ml_attack_probability"]

# Experimental contextual ranking:
# ML detection probability + matched CTI relevance + asset criticality.
#
# CVSS is unavailable for these alert records, so the ranking
# remains provisional and weights are normalized over available factors.
test["risk_fusion_score"] = 100.0 * (
    ML_WEIGHT * test["ml_attack_probability"]
    + CTI_WEIGHT * test["context_cti_relevance"]
    + ASSET_WEIGHT * test["criticality"]
) / AVAILABLE_WEIGHT

test["risk_score_status"] = "PROVISIONAL_CVSS_NOT_AVAILABLE"

evaluation_labels = pd.to_numeric(
    test["analyst_label"],
    errors="raise",
).astype(int).to_numpy()

if set(np.unique(evaluation_labels)) != {0, 1}:
    raise ValueError("Feedback labels must contain 0 and 1.")


# ============================================================
# 9. EVALUATE THE TWO RANKINGS
# ============================================================

ml_metrics = ranking_metrics(
    evaluation_labels,
    test["ml_only_score"].to_numpy(),
)

fusion_metrics = ranking_metrics(
    evaluation_labels,
    test["risk_fusion_score"].to_numpy(),
)

comparison = {
    "experiment": "synthetic_workflow_pilot_v0.2",
    "synthetic_data_only": True,
    "training_target": "true_positive on non-feedback alerts",
    "evaluation_target": "analyst_label on held-out feedback alerts",
    "training_rows": int(len(train)),
    "held_out_feedback_rows": int(len(test)),
    "feedback_is_independent_ground_truth": False,
    "cvss_context_available": False,
    "risk_fusion_score_is_provisional": True,
    "duplicate_ioc_groups": duplicate_groups,
    "duplicate_ioc_groups_with_conflicting_relevance": (
        conflicting_relevance_groups
    ),
    "cti_duplicate_handling": (
        "Keep first IOC occurrence, matching source generator lookup behavior"
    ),
    "weights_before_renormalization": {
        "ml_detection": ML_WEIGHT,
        "cti_relevance": CTI_WEIGHT,
        "asset_criticality": ASSET_WEIGHT,
    },
    "available_weight_sum": AVAILABLE_WEIGHT,
    "top_fraction": TOP_FRACTION,
    "ml_only": ml_metrics,
    "risk_fusion": fusion_metrics,
}

comparison["differences_fusion_minus_ml"] = {
    metric: (
        fusion_metrics[metric] - ml_metrics[metric]
    )
    for metric in [
        "average_precision",
        "roc_auc",
        "precision_at_k",
        "recall_at_k",
    ]
}

test["ml_only_rank"] = (
    test["ml_only_score"]
    .rank(method="min", ascending=False)
    .astype(int)
)

test["risk_fusion_rank"] = (
    test["risk_fusion_score"]
    .rank(method="min", ascending=False)
    .astype(int)
)


# ============================================================
# 10. SAVE TRACEABLE RESULTS
# ============================================================

output_columns = [
    "alert_id",
    "analyst_label",
    "analyst_decision",
    "ml_attack_probability",
    "ml_only_score",
    "context_cti_relevance",
    "criticality",
    "risk_fusion_score",
    "risk_score_status",
    "ml_only_rank",
    "risk_fusion_rank",
]

test[output_columns].sort_values(
    "risk_fusion_rank"
).to_csv(
    OUTPUT_SCORES,
    index=False,
)

with open(
    OUTPUT_METRICS,
    "w",
    encoding="utf-8",
) as file:
    json.dump(comparison, file, indent=2)


# ============================================================
# 11. PRINT RESULTS
# ============================================================

print("\n" + "=" * 72)
print("SYNTHETIC PILOT RESULTS")
print("=" * 72)

print("\nML-only ranking:")
for name, value in ml_metrics.items():
    print(f"  {name}: {value}")

print("\nProvisional risk-fusion ranking:")
for name, value in fusion_metrics.items():
    print(f"  {name}: {value}")

print("\nFusion minus ML-only:")
for name, value in comparison["differences_fusion_minus_ml"].items():
    print(f"  {name}: {value:+.6f}")

print("\nSaved:")
print("  Scores:", OUTPUT_SCORES)
print("  Metrics:", OUTPUT_METRICS)

print("\nIMPORTANT LIMITATIONS:")
print("- All cases and analyst feedback are synthetic.")
print("- Feedback labels were generated from synthetic labels.")
print("- The source generator used contextual factors to produce labels.")
print("- CVSS is not linked to these alert records.")
print("- Scores are provisional rankings, not calibrated risk probabilities.")
print("- Results cannot establish real-world research effectiveness.")

print("\nPilot completed.")