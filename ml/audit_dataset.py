
from pathlib import Path

import pandas as pd

DATASET = Path(__file__).resolve().parent / "dataset" / "subset0.csv"
TARGET = "label"
CHUNK_SIZE = 100_000
SAMPLE_FRACTION = 0.01

print("=" * 60)
print("CyberSense - Initial Leakage Audit")
print("=" * 60)
print(f"Dataset: {DATASET}")

if not DATASET.exists():
    raise FileNotFoundError(DATASET)

# Keep a small random sample from each chunk.
samples = []
rows_read = 0

for chunk in pd.read_csv(
    DATASET,
    chunksize=CHUNK_SIZE,
    low_memory=True,
):
    rows_read += len(chunk)

    if TARGET not in chunk.columns:
        raise ValueError(f"Missing target column: {TARGET}")

    samples.append(
        chunk.sample(
            frac=SAMPLE_FRACTION,
            random_state=42,
        )
    )

sample = pd.concat(samples, ignore_index=True)
print(f"\nRows scanned: {rows_read:,}")
print(f"Sample rows: {len(sample):,}")

# Remove every target/label column from candidate model inputs.
excluded = {"label", "category", "type"}
features = [c for c in sample.columns if c not in excluded]

y = pd.to_numeric(sample[TARGET], errors="coerce")
X = sample[features].apply(pd.to_numeric, errors="coerce")

print(f"Candidate input features: {len(features)}")
print(f"Missing target values in sample: {y.isna().sum():,}")

# Check features that exactly reproduce the target.
print("\n1. Features identical to label:")
exact_matches = []

for col in features:
    valid = y.notna() & X[col].notna()
    if valid.any() and (X.loc[valid, col] == y.loc[valid]).all():
        exact_matches.append(col)

if exact_matches:
    print(exact_matches)
else:
    print("None found in the sample.")

# Examine the strongest absolute numeric correlations.
print("\n2. Ten strongest absolute numeric correlations with label:")
audit = X.copy()
audit["_label"] = y

correlations = (
    audit.corr(numeric_only=True)["_label"]
    .drop("_label")
    .dropna()
)

if correlations.empty:
    print("No usable numeric correlations found.")
else:
    print(correlations.reindex(
        correlations.abs().sort_values(ascending=False).index
    ).head(10).to_string())

# Check duplicate feature vectors with conflicting labels in the sample.
print("\n3. Duplicate feature rows with conflicting labels:")
valid_rows = sample[TARGET].notna()
feature_sample = X.loc[valid_rows].copy()
label_sample = y.loc[valid_rows]

duplicate_check = feature_sample.copy()
duplicate_check["_label"] = label_sample.to_numpy()

duplicate_groups = duplicate_check.groupby(
    features,
    dropna=False,
    sort=False,
)["_label"].nunique()

conflicts = int((duplicate_groups > 1).sum())

print(f"Conflicting duplicate groups in sample: {conflicts:,}")

print("\nAudit complete.")
print("These sample checks do not prove the dataset is leakage-free.")