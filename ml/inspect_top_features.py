
from pathlib import Path
import joblib
import numpy as np
import pandas as pd

DATASET_PATH = Path("dataset/Subset0.csv")
MODEL_PATH = Path("cybersense_baseline_model.pkl")

print("CyberSense: Top Feature Investigation")
print("-" * 45)

if not DATASET_PATH.exists():
    raise FileNotFoundError(f"Dataset not found: {DATASET_PATH}")

if not MODEL_PATH.exists():
    raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

# 1. Load the previously trained model.
saved = joblib.load(MODEL_PATH)

if isinstance(saved, dict):
    model = saved["model"]
    feature_names = saved.get("feature_names")
else:
    model = saved
    feature_names = None

if feature_names is None:
    feature_names = getattr(model, "feature_names_in_", None)

if feature_names is None:
    raise ValueError("Could not find the model's feature names.")

# 2. Find the ten most important features.
importance = pd.DataFrame({
    "Feature": list(feature_names),
    "Importance": model.feature_importances_
})

top_features = (
    importance.sort_values("Importance", ascending=False)
    .head(10)["Feature"]
    .tolist()
)

print("\nTop 10 model features:")
print(
    importance.sort_values("Importance", ascending=False)
    .head(10).to_string(index=False)
)

# 3. Collect a manageable sample from the dataset.
# Read only the label and the ten selected features.
columns = ["label"] + top_features
candidates = []

print("\nReading a sample of the dataset...")

for chunk in pd.read_csv(
    DATASET_PATH,
    usecols=columns,
    chunksize=50000
):
    sample = chunk.sample(frac=0.02, random_state=42)
    candidates.append(sample)

data = pd.concat(candidates, ignore_index=True)
del candidates

data = data.sample(
    n=min(100000, len(data)),
    random_state=42
).reset_index(drop=True)

del sample

# 4. Clean selected numeric values.
for feature in top_features:
    data[feature] = pd.to_numeric(
        data[feature], errors="coerce"
    )

data.replace([np.inf, -np.inf], np.nan, inplace=True)

print(f"Sample records examined: {len(data):,}")
print("\nLabel counts:")
print(data["label"].value_counts().sort_index())

# 5. Compare feature values for normal and attack records.
for feature in top_features:
    normal = data.loc[data["label"] == 0, feature].dropna()
    attack = data.loc[data["label"] == 1, feature].dropna()

    print(f"\nFeature: {feature}")
    print(f"  Normal records: {len(normal):,}")
    print(f"  Attack records: {len(attack):,}")

    if len(normal) == 0 or len(attack) == 0:
        print("  Not enough valid values to compare.")
        continue

    print(
        f"  Normal median: {normal.median():.6g}"
    )
    print(
        f"  Attack median: {attack.median():.6g}"
    )
    print(
        f"  Normal range: {normal.min():.6g} to "
        f"{normal.max():.6g}"
    )
    print(
        f"  Attack range: {attack.min():.6g} to "
        f"{attack.max():.6g}"
    )

print("\nInvestigation complete.")
print(
    "Different feature values do not automatically mean "
    "data leakage. Feature definitions and data collection "
    "must also be checked."
)