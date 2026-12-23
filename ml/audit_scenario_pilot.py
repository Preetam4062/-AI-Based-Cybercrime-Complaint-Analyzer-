
import pandas as pd
from pathlib import Path

# ============================================================
# CYBERSENSE - SYNTHETIC SOC DATASET AUDIT
# Read-only: no model training or changes to existing files.
# ============================================================

DATA_DIR = Path("scenario_pilot_data")

alerts = pd.read_csv(DATA_DIR / "soc_alerts.csv")
assets = pd.read_csv(DATA_DIR / "assets.csv")
cti = pd.read_csv(DATA_DIR / "cti_indicators.csv")
feedback = pd.read_csv(DATA_DIR / "analyst_feedback.csv")

print("=" * 70)
print("CYBERSENSE - SCENARIO PILOT DATA AUDIT")
print("=" * 70)

# ------------------------------------------------------------
# 1. Basic counts and identifier uniqueness
# ------------------------------------------------------------

print("\n[1] RECORD COUNTS")

for name, df in [
    ("Alerts", alerts),
    ("Assets", assets),
    ("CTI indicators", cti),
    ("Analyst feedback", feedback),
]:
    print(f"{name}: {len(df):,} rows")

print("\n[2] IDENTIFIER QUALITY")

for name, df, key in [
    ("Alerts", alerts, "alert_id"),
    ("Assets", assets, "asset_id"),
    ("CTI", cti, "ioc_id"),
    ("Feedback", feedback, "alert_id"),
]:
    if key not in df.columns:
        print(f"{name}: missing identifier column {key}")
        continue

    print(
        f"{name}: unique IDs={df[key].nunique(dropna=True):,}, "
        f"missing IDs={df[key].isna().sum():,}, "
        f"duplicate ID rows={df[key].duplicated(keep=False).sum():,}"
    )

# ------------------------------------------------------------
# 2. Check alert-to-asset relationships
# ------------------------------------------------------------

print("\n[3] ALERT-TO-ASSET LINKAGE")

asset_ids = set(assets["asset_id"].dropna().astype(str))
alert_asset_ids = alerts["asset_id"].astype("string")

asset_linked = alert_asset_ids.isin(asset_ids)

print("Alerts linked to known assets:", int(asset_linked.sum()))
print("Alerts with missing/unmatched assets:", int((~asset_linked).sum()))
print("Distinct assets referenced by alerts:",
      alerts["asset_id"].nunique(dropna=True))
print("Assets in inventory:", len(assets))

criticality = pd.to_numeric(assets["criticality"], errors="coerce")

print("\nAsset criticality quality:")
print("Missing/non-numeric:", int(criticality.isna().sum()))
print("Minimum:", criticality.min())
print("Maximum:", criticality.max())

if ((criticality.dropna() < 0) | (criticality.dropna() > 1)).any():
    print("WARNING: Some criticality values fall outside [0, 1].")
else:
    print("All numeric criticality values are within [0, 1].")

# ------------------------------------------------------------
# 3. Check alert-to-CTI relationships
# ------------------------------------------------------------

print("\n[4] ALERT-TO-CTI LINKAGE")

matched = alerts["matched_ioc"].fillna("").astype(str).str.strip()
nonempty_matched = matched.ne("")

ioc_ids = set(cti["ioc_id"].dropna().astype(str).str.strip())
ioc_values = set(cti["ioc_value"].dropna().astype(str).str.strip())

print("Alerts with non-empty matched_ioc:", int(nonempty_matched.sum()))
print("matched_ioc values matching an IOC ID:",
      int(matched[nonempty_matched].isin(ioc_ids).sum()))
print("matched_ioc values matching an IOC value:",
      int(matched[nonempty_matched].isin(ioc_values).sum()))

# Also inspect whether source/destination IPs match CTI IP indicators.
ip_indicators = set(
    cti.loc[
        cti["ioc_type"].astype(str).str.lower().eq("ip"),
        "ioc_value"
    ].dropna().astype(str).str.strip()
)

src = alerts["source_ip"].fillna("").astype(str).str.strip()
dst = alerts["destination_ip"].fillna("").astype(str).str.strip()

src_match = src.isin(ip_indicators)
dst_match = dst.isin(ip_indicators)

print("Alerts whose source IP matches a CTI IP:", int(src_match.sum()))
print("Alerts whose destination IP matches a CTI IP:", int(dst_match.sum()))
print(
    "Alerts with either IP matched to CTI:",
    int((src_match | dst_match).sum())
)

print("\nExisting CTI relevance distribution:")
print(
    pd.to_numeric(alerts["cti_relevance"], errors="coerce")
    .describe()
    .round(3)
    .to_string()
)

# ------------------------------------------------------------
# 4. Examine the detection label
# ------------------------------------------------------------

print("\n[5] TRUE-POSITIVE LABEL")

labels = pd.to_numeric(alerts["true_positive"], errors="coerce")

print("Label values:")
print(labels.value_counts(dropna=False).sort_index().to_string())

print("\nLabel counts by severity:")
print(
    pd.crosstab(
        alerts["severity"],
        labels,
        dropna=False
    ).to_string()
)

numeric_fields = [
    "off_hours",
    "auth_failures",
    "process_anomaly_score",
    "network_volume_mb",
    "cti_relevance",
]

feature_frame = alerts[numeric_fields].apply(
    pd.to_numeric, errors="coerce"
)
feature_frame["true_positive"] = labels

print("\nNumeric feature means by true-positive label:")
print(
    feature_frame.groupby("true_positive")[numeric_fields]
    .mean()
    .round(3)
    .to_string()
)

# ------------------------------------------------------------
# 5. Check feedback linkage and label agreement
# ------------------------------------------------------------

print("\n[6] ANALYST FEEDBACK LINKAGE")

alert_ids = set(alerts["alert_id"].dropna().astype(str))
feedback_ids = feedback["alert_id"].dropna().astype(str)

feedback_linked = feedback_ids.isin(alert_ids)

print("Feedback records:", len(feedback))
print("Feedback records linked to alerts:", int(feedback_linked.sum()))
print("Feedback records with no matching alert:",
      int((~feedback_linked).sum()))

print("\nAnalyst decisions:")
print(
    feedback["analyst_decision"]
    .value_counts(dropna=False)
    .to_string()
)

print("\nAnalyst label distribution:")
print(
    feedback["analyst_label"]
    .value_counts(dropna=False)
    .sort_index()
    .to_string()
)

joined = feedback.merge(
    alerts[["alert_id", "true_positive"]],
    on="alert_id",
    how="inner",
    validate="many_to_one"
)

feedback_labels = pd.to_numeric(
    joined["analyst_label"], errors="coerce"
)
joined_labels = pd.to_numeric(
    joined["true_positive"], errors="coerce"
)

valid = feedback_labels.notna() & joined_labels.notna()
joined = joined.loc[valid].copy()
feedback_labels = feedback_labels.loc[valid]
joined_labels = joined_labels.loc[valid]

if len(joined):
    agreement = (feedback_labels.to_numpy() ==
                 joined_labels.to_numpy()).mean()

    print("\nFeedback-vs-true_positive agreement:")
    print(f"{agreement:.3%} ({len(joined):,} comparable records)")

    print("\nCross-tab: true_positive vs analyst_label")
    print(
        pd.crosstab(
            joined_labels,
            feedback_labels,
            rownames=["true_positive"],
            colnames=["analyst_label"],
        ).to_string()
    )

    print("\nCross-tab: analyst decision vs analyst label")
    print(
        pd.crosstab(
            joined["analyst_decision"],
            joined["analyst_label"],
        ).to_string()
    )
else:
    print("No comparable feedback labels were available.")

# ------------------------------------------------------------
# 6. Check duplicated alert payloads
# ------------------------------------------------------------

print("\n[7] DUPLICATE ALERT PAYLOADS")

payload_cols = [
    column for column in alerts.columns
    if column not in {"alert_id", "timestamp"}
]

duplicate_payload = alerts.duplicated(
    subset=payload_cols,
    keep=False
)

print(
    "Rows sharing identical payloads (excluding ID and timestamp):",
    int(duplicate_payload.sum())
)

print("\n" + "=" * 70)
print("AUDIT COMPLETE")
print("Synthetic-data audit only; no model was trained.")
print("=" * 70)