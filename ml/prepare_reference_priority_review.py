
"""
CyberSense - Blinded Reference-Priority Review Pack

Creates two independent review copies for the 220 synthetic
alerts that appear in analyst_feedback.csv.

Reviewers must not see:
- true_positive
- analyst_label
- analyst_decision
- existing ML scores or risk-fusion scores

Outputs inside scenario_pilot_data:
- reference_priority_review_pack_A.csv
- reference_priority_review_pack_B.csv
- reference_priority_key_PRIVATE.csv
- reference_priority_rubric.md

IMPORTANT:
This prepares an independent review process for synthetic cases.
It does not create reference labels or prove real-world effectiveness.
Keep the private key separate from the reviewer copies.
"""

from pathlib import Path

import numpy as np
import pandas as pd


# ============================================================
# SETTINGS
# ============================================================

DATA_DIR = Path("scenario_pilot_data")
RANDOM_SEED = 20261011

ALERTS_FILE = DATA_DIR / "soc_alerts.csv"
ASSETS_FILE = DATA_DIR / "assets.csv"
CTI_FILE = DATA_DIR / "cti_indicators.csv"
FEEDBACK_FILE = DATA_DIR / "analyst_feedback.csv"

OUTPUT_A = DATA_DIR / "reference_priority_review_pack_A.csv"
OUTPUT_B = DATA_DIR / "reference_priority_review_pack_B.csv"
PRIVATE_KEY = DATA_DIR / "reference_priority_key_PRIVATE.csv"
RUBRIC_FILE = DATA_DIR / "reference_priority_rubric.md"


# ============================================================
# HELPERS
# ============================================================

def require_columns(df, required, file_name):
    missing = sorted(set(required) - set(df.columns))

    if missing:
        raise ValueError(
            f"{file_name} is missing required columns: {missing}"
        )


# ============================================================
# 1. LOAD SOURCE FILES
# ============================================================

print("=" * 72)
print("CYBERSENSE - BLINDED REFERENCE-PRIORITY REVIEW PACK")
print("=" * 72)

alerts = pd.read_csv(ALERTS_FILE)
assets = pd.read_csv(ASSETS_FILE)
cti = pd.read_csv(CTI_FILE)
feedback = pd.read_csv(FEEDBACK_FILE)

require_columns(
    alerts,
    [
        "alert_id",
        "timestamp",
        "source",
        "alert_type",
        "severity",
        "asset_id",
        "off_hours",
        "auth_failures",
        "process_anomaly_score",
        "network_volume_mb",
        "matched_ioc",
        "cti_relevance",
    ],
    ALERTS_FILE.name,
)

require_columns(
    assets,
    ["asset_id", "asset_type", "business_unit", "criticality"],
    ASSETS_FILE.name,
)

require_columns(
    cti,
    ["ioc_value", "tactic", "relevance", "confidence", "source"],
    CTI_FILE.name,
)

require_columns(
    feedback,
    ["alert_id"],
    FEEDBACK_FILE.name,
)

if alerts["alert_id"].duplicated().any():
    raise ValueError("Alert IDs must be unique.")

if assets["asset_id"].duplicated().any():
    raise ValueError("Asset IDs must be unique.")

if feedback["alert_id"].duplicated().any():
    raise ValueError("Feedback alert IDs must be unique.")

if cti["ioc_value"].isna().any():
    raise ValueError("CTI contains a missing IOC value.")


# ============================================================
# 2. SELECT THE SAME 220 HELD-OUT CASES
# ============================================================

feedback_ids = set(feedback["alert_id"].astype(str))
available_ids = set(alerts["alert_id"].astype(str))

unknown_ids = feedback_ids - available_ids

if unknown_ids:
    raise ValueError(
        "Feedback references alerts that do not exist in soc_alerts.csv."
    )

selected = alerts.loc[
    alerts["alert_id"].astype(str).isin(feedback_ids)
].copy()

if len(selected) != len(feedback):
    raise ValueError(
        "The selected alert count does not match the feedback record count."
    )

print("\nSelected synthetic cases:", len(selected))


# ============================================================
# 3. JOIN ASSET CONTEXT
# ============================================================

selected = selected.merge(
    assets[
        [
            "asset_id",
            "asset_type",
            "business_unit",
            "criticality",
        ]
    ],
    on="asset_id",
    how="left",
    validate="many_to_one",
)

if selected["criticality"].isna().any():
    raise ValueError("Some alerts have missing asset criticality.")

selected["criticality"] = pd.to_numeric(
    selected["criticality"],
    errors="raise",
)

if not selected["criticality"].between(0, 1).all():
    raise ValueError("Asset criticality must be within [0, 1].")


# ============================================================
# 4. JOIN SYNTHETIC CTI CONTEXT
# ============================================================

# The source generator uses the first matching CTI record for a
# given IOC value. Preserve this behavior for consistency.
cti_first = cti.drop_duplicates(
    subset=["ioc_value"],
    keep="first",
).copy()

selected["_ioc_key"] = (
    selected["matched_ioc"]
    .fillna("")
    .astype(str)
    .str.strip()
)

cti_first["_ioc_key"] = (
    cti_first["ioc_value"]
    .fillna("")
    .astype(str)
    .str.strip()
)

selected = selected.merge(
    cti_first[
        [
            "_ioc_key",
            "tactic",
            "confidence",
            "source",
        ]
    ].rename(
        columns={
            "tactic": "cti_tactic",
            "confidence": "cti_confidence",
            "source": "cti_source",
        }
    ),
    on="_ioc_key",
    how="left",
    validate="many_to_one",
)

has_ioc = selected["_ioc_key"].ne("")

missing_cti = (
    has_ioc
    & selected["cti_source"].isna()
)

if missing_cti.any():
    raise ValueError(
        "Some non-empty matched_ioc values have no matching CTI record."
    )

selected["cti_match_basis"] = np.where(
    has_ioc,
    (
        "Synthetic matched_ioc linkage; "
        "source/destination IP association is not established."
    ),
    "No synthetic matched IOC recorded.",
)

# We do not invent CVE/CVSS mappings. This dataset contains no
# verified link from these alerts to a particular vulnerability.


# ============================================================
# 5. CREATE BLINDED CASE IDS
# ============================================================

evidence_columns = [
    "timestamp",
    "source",
    "alert_type",
    "severity",
    "asset_type",
    "business_unit",
    "criticality",
    "off_hours",
    "auth_failures",
    "process_anomaly_score",
    "network_volume_mb",
    "matched_ioc",
    "cti_relevance",
    "cti_tactic",
    "cti_confidence",
    "cti_source",
    "cti_match_basis",
]

evidence = selected[
    ["alert_id"] + evidence_columns
].copy()

evidence = evidence.rename(
    columns={
        "severity": "reported_severity",
        "criticality": "asset_criticality",
    }
)

# Shuffle cases and assign neutral IDs. The same ordering is used
# in both reviewer packs; the private mapping is stored separately.
rng = np.random.default_rng(RANDOM_SEED)

permutation = rng.permutation(len(evidence))
evidence = evidence.iloc[permutation].reset_index(drop=True)

case_ids = [
    f"CASE-{i:04d}"
    for i in range(1, len(evidence) + 1)
]

private_key = pd.DataFrame({
    "case_id": case_ids,
    "alert_id": evidence["alert_id"].astype(str),
})

evidence.insert(0, "case_id", case_ids)


# ============================================================
# 6. PREPARE REVIEWER RESPONSE FIELDS
# ============================================================

# These fields are intentionally blank. Do not populate them from
# true_positive, analyst_feedback, or any model ranking.
review_fields = [
    "reference_priority",
    "reviewer_rationale",
    "evidence_fields_used",
    "reviewer_confidence",
    "reviewer_id",
    "review_date",
]

for field in review_fields:
    evidence[field] = ""

# Prevent accidental leakage of target or model fields.
forbidden_fields = {
    "true_positive",
    "analyst_label",
    "analyst_decision",
    "comment",
    "ml_attack_probability",
    "ml_only_score",
    "risk_fusion_score",
    "ml_only_rank",
    "risk_fusion_rank",
}

leaked_fields = forbidden_fields.intersection(evidence.columns)

if leaked_fields:
    raise ValueError(
        f"Review pack contains forbidden fields: {sorted(leaked_fields)}"
    )

# Keep the private key separate from the reviewer material.
private_key.to_csv(
    PRIVATE_KEY,
    index=False,
    encoding="utf-8-sig",
)

# The two packs contain identical cases but separate blank review forms.
evidence.to_csv(
    OUTPUT_A,
    index=False,
    encoding="utf-8-sig",
)

evidence.to_csv(
    OUTPUT_B,
    index=False,
    encoding="utf-8-sig",
)


# ============================================================
# 7. WRITE THE REVIEW RUBRIC
# ============================================================

rubric = """# CyberSense: Synthetic Reference-Priority Review Rubric

## Purpose

This review asks an independent reviewer to assess the urgency of
each synthetic SOC alert using the evidence provided in the review
pack.

The cases are synthetic educational scenarios. The resulting labels
must not be described as real-world incident outcomes.

## Priority categories

Choose exactly one category for each case.

- **P1 - Critical:** Evidence indicates a credible possibility of
  active compromise or urgent, potentially severe business impact.
  Immediate security-team attention is warranted.

- **P2 - High:** There is substantial evidence of a serious security
  concern, or a plausible threat with potentially material impact.
  Prompt investigation is warranted.

- **P3 - Medium:** The alert presents a plausible concern but evidence
  or impact is inconclusive. Further investigation is appropriate
  through the normal triage workflow.

- **P4 - Low:** Evidence is weak, isolated, or insufficient to justify
  urgent action based on the supplied information. Routine review or
  monitoring may be appropriate.

These categories express urgency and potential impact, not whether an
alert is necessarily a true positive.

## Instructions for reviewers

1. Review each case independently.
2. Do not infer a priority mechanically from one field.
3. Consider the reported severity, observed behavior, asset context,
   and any matched CTI information together.
4. Do not invent missing evidence. When evidence is insufficient,
   choose a priority based on the available information and explain
   the uncertainty in the rationale.
5. Do not assume that a matched IOC proves compromise.
6. Do not assume that high asset criticality alone proves an attack.
7. Do not assign a priority based on an alert's original identifier.
8. Do not view model scores, ranks, true-positive labels, analyst
   feedback labels, or decisions before completing the review.
9. Provide a brief rationale and name the evidence fields supporting
   the decision.
10. Use a reviewer identifier and review date. Do not include personal
    or confidential information in the rationale.

## Evidence limitations

The dataset is synthetic. Its CTI indicator links are generated
associations; direct source/destination IP matching has not been
established for these alerts.

The supplied files do not establish a verified CVE/CVSS relationship
for each alert. Do not infer one.

## Independent review and adjudication

Ideally, two reviewers should complete separate copies without
consulting each other. Keep their original decisions unchanged.

After both reviews are returned:
- measure exact agreement;
- report agreement by priority category;
- resolve disagreements using a documented adjudication discussion;
- preserve the original reviewer labels and record the final adjudicated
  priority separately.

Do not show either reviewer the model scores before the independent
labels are finalized.

## Reporting limitation

This process yields human-assessed reference priorities for synthetic
scenarios only. It can evaluate consistency and workflow feasibility,
but it cannot establish operational effectiveness in a real SOC.
"""

RUBRIC_FILE.write_text(rubric, encoding="utf-8")

print("\n" + "=" * 72)
print("REVIEW PACK CREATION COMPLETE")
print("=" * 72)

print("Cases prepared:", len(evidence))
print("Reviewer A:", OUTPUT_A)
print("Reviewer B:", OUTPUT_B)
print("Private mapping key:", PRIVATE_KEY)
print("Review rubric:", RUBRIC_FILE)

print("\nIMPORTANT:")
print("- Keep the PRIVATE key confidential.")
print("- Send only the review packs and rubric to reviewers.")
print("- Reviewers must not see model scores or existing labels.")
print("- Do not call the resulting labels real-world ground truth.")
print("- No trained model or original dataset was modified.")