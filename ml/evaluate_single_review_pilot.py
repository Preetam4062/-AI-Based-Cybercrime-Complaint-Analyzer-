
"""
CyberSense - Single-Reviewer Synthetic Pilot Evaluation

Reads the completed 50-case review file locally and compares the
human-assigned P1-P4 priorities against ML-only and risk-fusion scores.

No files are uploaded or transmitted.
The private mapping key stays on your computer.

This is a small, single-reviewer evaluation of synthetic scenarios,
not proof of real-world SOC effectiveness.
"""

import json
import math
import re
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import ndcg_score


# ============================================================
# FILES
# ============================================================

DATA_DIR = Path("scenario_pilot_data")

REVIEW_FILE = DATA_DIR / "review_pack_single_50_completed.csv"
PRIVATE_KEY_FILE = DATA_DIR / "reference_priority_key_PRIVATE.csv"
RANKINGS_FILE = DATA_DIR / "synthetic_pilot_rankings.csv"

OUTPUT_CASES = DATA_DIR / "single_review_pilot_results.csv"
OUTPUT_SUMMARY = DATA_DIR / "single_review_pilot_summary.json"

TOP_FRACTION = 0.25

# Higher numbers mean greater urgency.
PRIORITY_URGENCY = {
    "P1": 4,
    "P2": 3,
    "P3": 2,
    "P4": 1,
}

# Graded relevance for NDCG.
PRIORITY_RELEVANCE = {
    "P1": 3,
    "P2": 2,
    "P3": 1,
    "P4": 0,
}


# ============================================================
# HELPERS
# ============================================================

def normalize_priority(value):
    """Accept P1, P1 - Critical, P2 - High, etc."""

    if pd.isna(value) or not str(value).strip():
        return None

    match = re.search(
        r"\b(P[1-4])\b",
        str(value).strip().upper(),
    )

    if not match:
        raise ValueError(
            f"Invalid priority {value!r}. "
            "Use P1, P2, P3, or P4."
        )

    return match.group(1)


def require_columns(df, columns, filename):
    missing = sorted(set(columns) - set(df.columns))

    if missing:
        raise ValueError(
            f"{filename} is missing columns: {missing}"
        )


def calculate_ranking_metrics(
    priorities,
    scores,
    method_name,
    top_fraction=TOP_FRACTION,
):
    """
    Evaluate a ranking against human-assigned ordinal priorities.

    P1 and P2 are considered urgent for the top-k analysis.
    """

    priorities = list(priorities)
    scores = np.asarray(scores, dtype=float)

    if len(priorities) != len(scores):
        raise ValueError("Priority and score counts do not match.")

    if len(scores) < 2:
        raise ValueError("At least two reviewed cases are required.")

    if not np.isfinite(scores).all():
        raise ValueError(f"{method_name} contains invalid scores.")

    urgency = np.array(
        [PRIORITY_URGENCY[p] for p in priorities],
        dtype=int,
    )

    relevance = np.array(
        [PRIORITY_RELEVANCE[p] for p in priorities],
        dtype=int,
    )

    # Spearman correlation measures whether higher scores generally
    # correspond to higher urgency. Ties are handled by rank correlation.
    urgency_series = pd.Series(urgency)
    score_series = pd.Series(scores)

    spearman = urgency_series.corr(
        score_series,
        method="spearman",
    )

    k = max(1, math.ceil(len(scores) * top_fraction))
    order = np.argsort(-scores, kind="stable")
    top_indices = order[:k]

    urgent = np.isin(
        np.array(priorities, dtype=object),
        ["P1", "P2"],
    )

    total_urgent = int(urgent.sum())
    urgent_in_top_k = int(urgent[top_indices].sum())

    precision_at_k = urgent_in_top_k / k
    recall_at_k = (
        urgent_in_top_k / total_urgent
        if total_urgent else None
    )

    # NDCG measures how well the highest-urgency cases appear
    # near the top of the ranking.
    ndcg = ndcg_score(
        [relevance],
        [scores],
        k=k,
    )

    return {
        "method": method_name,
        "case_count": int(len(scores)),
        "spearman_priority_correlation": (
            float(spearman)
            if pd.notna(spearman) else None
        ),
        "ndcg_at_k": float(ndcg),
        "top_k": int(k),
        "top_k_fraction": float(top_fraction),
        "urgent_cases_total_P1_or_P2": total_urgent,
        "urgent_cases_found_in_top_k": urgent_in_top_k,
        "precision_at_k_for_P1_or_P2": float(precision_at_k),
        "recall_at_k_for_P1_or_P2": (
            float(recall_at_k)
            if recall_at_k is not None else None
        ),
    }


# ============================================================
# 1. CHECK REQUIRED FILES
# ============================================================

print("=" * 72)
print("CYBERSENSE - SINGLE-REVIEWER PILOT EVALUATION")
print("Local processing only; no file uploads.")
print("=" * 72)

for path in [
    REVIEW_FILE,
    PRIVATE_KEY_FILE,
    RANKINGS_FILE,
]:
    if not path.exists():
        raise FileNotFoundError(
            f"Required file not found: {path}\n"
            "Check the filename and ensure you are running this "
            "script from the ml folder."
        )

review = pd.read_csv(
    REVIEW_FILE,
    dtype={"case_id": str},
)

# Only count cases as human-reviewed when status, reviewer identity,
# and review date are explicitly recorded.
verification_columns = {
    "human_verification_status",
    "reviewer_id",
    "review_date",
}
verified = (
    verification_columns.issubset(review.columns)
    and not review.empty
    and review["human_verification_status"].astype(str).str.strip().eq("Reviewed").all()
    and review["reviewer_id"].astype(str).str.strip().ne("").all()
    and review["review_date"].astype(str).str.strip().ne("").all()
)

if not verified:
    raise SystemExit(
        "Evaluation stopped: reference priorities are not verified as "
        "human-reviewed. The existing saved summary was not modified."
    )

private_key = pd.read_csv(
    PRIVATE_KEY_FILE,
    dtype={"case_id": str, "alert_id": str},
)

rankings = pd.read_csv(
    RANKINGS_FILE,
    dtype={"alert_id": str},
)

require_columns(
    review,
    [
        "case_id",
        "reference_priority",
        "reviewer_rationale",
    ],
    REVIEW_FILE.name,
)

require_columns(
    private_key,
    ["case_id", "alert_id"],
    PRIVATE_KEY_FILE.name,
)

require_columns(
    rankings,
    [
        "alert_id",
        "ml_only_score",
        "risk_fusion_score",
    ],
    RANKINGS_FILE.name,
)

if review["case_id"].duplicated().any():
    raise ValueError("Review file contains duplicate case IDs.")

if private_key["case_id"].duplicated().any():
    raise ValueError("Private mapping key contains duplicate case IDs.")

if rankings["alert_id"].duplicated().any():
    raise ValueError("Ranking file contains duplicate alert IDs.")

print("\nReview rows:", len(review))


# ============================================================
# 2. VALIDATE THE COMPLETED HUMAN PRIORITIES
# ============================================================

review["reference_priority"] = review[
    "reference_priority"
].apply(normalize_priority)

missing_priorities = review[
    review["reference_priority"].isna()
]

if not missing_priorities.empty:
    raise ValueError(
        f"{len(missing_priorities)} cases have no completed priority. "
        "Finish those reviews before running the evaluation."
    )

if len(review) != 50:
    print(
        "\nWARNING: Expected 50 cases, but found",
        len(review),
    )

print("\nHuman-assigned priority distribution:")
print(
    review["reference_priority"]
    .value_counts()
    .reindex(["P1", "P2", "P3", "P4"], fill_value=0)
    .to_string()
)


# ============================================================
# 3. MAP REVIEWED CASES TO ORIGINAL ALERTS LOCALLY
# ============================================================

# This mapping is only performed on your own computer.
# The original alert IDs are not written to the result summary.

linked = review.merge(
    private_key,
    on="case_id",
    how="left",
    validate="one_to_one",
)

if linked["alert_id"].isna().any():
    raise ValueError(
        "Some reviewed case IDs could not be found in the private mapping key."
    )

linked = linked.merge(
    rankings[
        [
            "alert_id",
            "ml_attack_probability",
            "ml_only_score",
            "risk_fusion_score",
        ]
    ],
    on="alert_id",
    how="left",
    validate="one_to_one",
)

if linked["ml_only_score"].isna().any():
    raise ValueError(
        "Some reviewed alerts have no corresponding ML-only ranking."
    )

if linked["risk_fusion_score"].isna().any():
    raise ValueError(
        "Some reviewed alerts have no corresponding risk-fusion ranking."
    )

print("\nReviewed cases matched to model rankings:", len(linked))


# ============================================================
# 4. EVALUATE BOTH RANKINGS
# ============================================================

priorities = linked["reference_priority"].tolist()

ml_metrics = calculate_ranking_metrics(
    priorities,
    linked["ml_only_score"].to_numpy(),
    "ML-only",
)

fusion_metrics = calculate_ranking_metrics(
    priorities,
    linked["risk_fusion_score"].to_numpy(),
    "Risk-Fusion",
)

comparison = {
    "experiment": "single_reviewer_synthetic_pilot",
    "synthetic_data": True,
    "reviewer_count": 1 if verified else 0,
    "evaluated_case_count": len(linked),
    "verified_human_reviewed_case_count": len(linked) if verified else 0,
    "reference_priority_source": (
        "Human-reviewed priorities with reviewer records verified"
        if verified else
        "Unverified reference priorities; human review is not established"
    ),
    "not_independent_multi_reviewer_validation": True,
    "metrics": {
        "ml_only": ml_metrics,
        "risk_fusion": fusion_metrics,
    },
    "fusion_minus_ml_only": {},
    "limitations": [
        "The source scenarios are synthetic.",
        (
            "Human review is not verified; the review file is marked "
            "'Not yet reviewed' or lacks complete reviewer identity/date records."
            if not verified else
            "Only one reviewer supplied reference priorities."
        ),
        "Reference priorities may be influenced by AI-generated draft suggestions.",
        "CVSS is not linked to these alert cases.",
        "The original synthetic generator uses contextual factors "
        "when generating true_positive labels.",
        "Results do not establish real-world SOC effectiveness.",
    ],
}

for metric in [
    "spearman_priority_correlation",
    "ndcg_at_k",
    "precision_at_k_for_P1_or_P2",
    "recall_at_k_for_P1_or_P2",
]:
    ml_value = ml_metrics[metric]
    fusion_value = fusion_metrics[metric]

    comparison["fusion_minus_ml_only"][metric] = (
        fusion_value - ml_value
        if ml_value is not None and fusion_value is not None
        else None
    )


# ============================================================
# 5. CREATE A LOCAL CASE-LEVEL REPORT
# ============================================================

linked["priority_urgency"] = (
    linked["reference_priority"]
    .map(PRIORITY_URGENCY)
)

linked["ml_only_rank"] = (
    linked["ml_only_score"]
    .rank(method="min", ascending=False)
    .astype(int)
)

linked["risk_fusion_rank"] = (
    linked["risk_fusion_score"]
    .rank(method="min", ascending=False)
    .astype(int)
)

# Exclude original alert IDs, private mappings, and free-text reviewer
# rationales from the case-level comparison report.
result_columns = [
    "case_id",
    "reference_priority",
    "priority_urgency",
    "ml_only_score",
    "ml_only_rank",
    "risk_fusion_score",
    "risk_fusion_rank",
]

linked[result_columns].sort_values(
    "risk_fusion_rank"
).to_csv(
    OUTPUT_CASES,
    index=False,
    encoding="utf-8-sig",
)

with open(
    OUTPUT_SUMMARY,
    "w",
    encoding="utf-8",
) as file:
    json.dump(comparison, file, indent=2)


# ============================================================
# 6. PRINT A COMPACT SUMMARY
# ============================================================

print("\n" + "=" * 72)
print("SINGLE-REVIEWER PILOT RESULTS")
print("=" * 72)

for name, metrics in [
    ("ML-only", ml_metrics),
    ("Risk-Fusion", fusion_metrics),
]:
    print(f"\n{name}")

    for metric, value in metrics.items():
        if metric != "method":
            print(f"  {metric}: {value}")

print("\n" + "-" * 72)
print("Risk-Fusion minus ML-only")

for metric, difference in comparison[
    "fusion_minus_ml_only"
].items():
    print(f"  {metric}: {difference}")

print("\nSaved local files:")
print("  Case results:", OUTPUT_CASES)
print("  Summary metrics:", OUTPUT_SUMMARY)

print("\nIMPORTANT:")
print("- This is a single-reviewer synthetic pilot.")
print("- These results are exploratory, not real-world validation.")
print("- No review file or private mapping key was uploaded.")
print("\nEvaluation completed.")