
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import roc_auc_score

DATASET = Path("dataset/Subset0.csv")
CHUNK_SIZE = 50000
EXCLUDED = {"label", "category", "type", "LPT", "SIT", "FPT", "STT"}

# Read the column names without loading the dataset.
columns = pd.read_csv(DATASET, nrows=0).columns.tolist()
features = [c for c in columns if c not in EXCLUDED]

parts = []
print("Sampling Subset0.csv in chunks...")

for chunk in pd.read_csv(DATASET, chunksize=CHUNK_SIZE):
    chunk = chunk.sample(frac=0.02, random_state=42)
    parts.append(chunk[["label"] + features])

data = pd.concat(parts, ignore_index=True)
del parts

data = data.sample(
    n=min(100000, len(data)),
    random_state=42
).reset_index(drop=True)

print(f"Rows examined: {len(data):,}")

y = pd.to_numeric(data["label"], errors="coerce")
valid_labels = y.isin([0, 1])
data = data.loc[valid_labels].copy()
y = y.loc[valid_labels].astype(int)

results = []

for feature in features:
    values = pd.to_numeric(data[feature], errors="coerce")
    values = values.replace([np.inf, -np.inf], np.nan)

    valid = values.notna()
    x = values.loc[valid]
    target = y.loc[valid]

    if target.nunique() != 2 or x.nunique() < 2:
        continue

    auc = roc_auc_score(target, x)
    directional_auc = max(auc, 1 - auc)

    normal = x[target == 0]
    attack = x[target == 1]

    ranges_overlap = (
        max(normal.min(), attack.min())
        <= min(normal.max(), attack.max())
    )

    results.append({
        "Feature": feature,
        "Single_feature_AUC": directional_auc,
        "Ranges_overlap": ranges_overlap,
        "Normal_median": normal.median(),
        "Attack_median": attack.median(),
    })

results = pd.DataFrame(results).sort_values(
    "Single_feature_AUC", ascending=False
)

print("\nTop 20 individual features:")
print(results.head(20).to_string(index=False))

print("\nFeatures with AUC >= 0.99:")
print(
    results[results["Single_feature_AUC"] >= 0.99]
    .to_string(index=False)
)

results.to_csv("single_feature_scores.csv", index=False)
print("\nSaved complete results to single_feature_scores.csv")