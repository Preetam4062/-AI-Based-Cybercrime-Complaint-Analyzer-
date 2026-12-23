
from pathlib import Path

import numpy as np
import pandas as pd

from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    classification_report,
    confusion_matrix,
    average_precision_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline

DATASET = Path(__file__).resolve().parent / "dataset" / "subset0.csv"
CHUNK_SIZE = 100_000
SAMPLE_FRACTION = 0.01
RANDOM_STATE = 42

print("=" * 60)
print("CyberSense - Random Forest Evaluation")
print("=" * 60)

if not DATASET.exists():
    raise FileNotFoundError(DATASET)

# Read a reproducible sample without loading the entire CSV.
samples = []

for chunk_number, chunk in enumerate(
    pd.read_csv(DATASET, chunksize=CHUNK_SIZE, low_memory=True)
):
    samples.append(
        chunk.sample(
            frac=SAMPLE_FRACTION,
            random_state=RANDOM_STATE + chunk_number,
        )
    )

data = pd.concat(samples, ignore_index=True)
print(f"Sample rows loaded: {len(data):,}")

TARGET = "label"
EXCLUDED = {"label", "category", "type"}

if TARGET not in data.columns:
    raise ValueError("The dataset has no 'label' column.")

y = pd.to_numeric(data[TARGET], errors="coerce")
valid = y.isin([0, 1])

data = data.loc[valid].copy()
y = y.loc[valid].astype(int)

X = data.drop(
    columns=[c for c in EXCLUDED if c in data.columns]
)

# Keep numeric features only; convert invalid values to missing.
X = X.apply(pd.to_numeric, errors="coerce")
X = X.replace([np.inf, -np.inf], np.nan)

# Drop features that contain no usable numeric values.
X = X.dropna(axis=1, how="all")

# Remove exact duplicate feature rows for this preliminary experiment.
# This avoids identical feature vectors appearing on both sides of the split.
combined = X.copy()
combined["_target"] = y.to_numpy()

before = len(combined)
combined = combined.drop_duplicates()
removed = before - len(combined)

y = combined.pop("_target").astype(int)
X = combined

print(f"Rows after removing exact duplicate feature/label rows: {len(X):,}")
print(f"Duplicate rows removed: {removed:,}")
print(f"Input features: {X.shape[1]}")
print("Class distribution:")
print(y.value_counts().sort_index().to_string())

if y.nunique() != 2 or y.value_counts().min() < 2:
    raise ValueError("Insufficient examples for binary stratified evaluation.")

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=RANDOM_STATE,
    stratify=y,
)

print(f"\nTraining rows: {len(X_train):,}")
print(f"Testing rows: {len(X_test):,}")

model = make_pipeline(
    SimpleImputer(strategy="median"),
    RandomForestClassifier(
        n_estimators=150,
        class_weight="balanced_subsample",
        random_state=RANDOM_STATE,
        n_jobs=-1,
    ),
)

print("\nTraining Random Forest...")
model.fit(X_train, y_train)

predictions = model.predict(X_test)
probabilities = model.predict_proba(X_test)[:, 1]

print("\n" + "=" * 60)
print("TEST RESULTS")
print("=" * 60)

print(f"Accuracy:          {accuracy_score(y_test, predictions):.4f}")
print(f"Balanced accuracy: {balanced_accuracy_score(y_test, predictions):.4f}")
print(f"Attack PR-AUC:     {average_precision_score(y_test, probabilities):.4f}")
print(f"ROC-AUC:           {roc_auc_score(y_test, probabilities):.4f}")

print("\nClassification report:")
print(
    classification_report(
        y_test,
        predictions,
        labels=[0, 1],
        target_names=["Normal (0)", "Attack (1)"],
        digits=4,
        zero_division=0,
    )
)

print("Confusion matrix (rows=actual, columns=predicted):")
print(confusion_matrix(y_test, predictions, labels=[0, 1]))

print("\nEvaluation completed.")
print("These results apply to this sampled random split only.")