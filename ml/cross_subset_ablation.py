
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
    classification_report,
)

DATASET_DIR = Path("dataset")
CHUNK_SIZE = 50000
SAMPLE_FRACTION = 0.02
EXCLUDED = {"LPT", "SIT", "FPT", "STT"}

def load_sample(filename, required_columns=None, target_size=100000):
    path = DATASET_DIR / filename
    pieces = []
    rows_scanned = 0

    print(f"\nReading {filename} in chunks...")

    for chunk in pd.read_csv(path, chunksize=CHUNK_SIZE):
        rows_scanned += len(chunk)

        if required_columns is not None:
            chunk = chunk[required_columns]

        pieces.append(
            chunk.sample(frac=SAMPLE_FRACTION, random_state=42)
        )

    candidates = pd.concat(pieces, ignore_index=True)
    del pieces

    print(f"Rows scanned: {rows_scanned:,}")
    print(f"Candidate rows: {len(candidates):,}")

    if len(candidates) < target_size:
        raise ValueError(
            f"Not enough candidate rows in {filename}: "
            f"{len(candidates):,}"
        )

    data = candidates.sample(
        n=target_size,
        random_state=42
    ).reset_index(drop=True)

    del candidates
    return data

def prepare_features(data, feature_names):
    X = data[feature_names].copy()

    for col in feature_names:
        X[col] = pd.to_numeric(X[col], errors="coerce")

    X.replace([np.inf, -np.inf], np.nan, inplace=True)
    X.fillna(0, inplace=True)

    y = pd.to_numeric(data["label"], errors="raise").astype(int)

    if not set(y.unique()).issubset({0, 1}):
        raise ValueError("Expected binary labels 0 and 1.")

    return X, y

# Verify both subsets have the same columns.
header0 = pd.read_csv(DATASET_DIR / "Subset0.csv", nrows=0).columns.tolist()
header1 = pd.read_csv(DATASET_DIR / "Subset1.csv", nrows=0).columns.tolist()

if header0 != header1:
    raise ValueError("Subset0 and Subset1 columns do not match.")

feature_names = [
    col for col in header0
    if col not in {"label", "category", "type"}
    and col not in EXCLUDED
]

print(f"\nFeatures retained: {len(feature_names)}")
print(f"Features excluded for this test: {sorted(EXCLUDED)}")

# Train on Subset0 and evaluate on Subset1.
train = load_sample("Subset0.csv", target_size=100000)
test = load_sample(
    "Subset1.csv",
    target_size=50000
)

X_train, y_train = prepare_features(train, feature_names)
X_test, y_test = prepare_features(test, feature_names)

del train, test

print("\nTraining labels:")
print(y_train.value_counts().sort_index())

print("\nTesting labels:")
print(y_test.value_counts().sort_index())

print("\nTraining diagnostic Random Forest...")

model = RandomForestClassifier(
    n_estimators=50,
    max_depth=20,
    random_state=42,
    n_jobs=-1,
    class_weight="balanced"
)

model.fit(X_train, y_train)

print("\nEvaluating on Subset1...")
predictions = model.predict(X_test)
probabilities = model.predict_proba(X_test)[:, 1]

print("\nRESULTS WITHOUT THE FOUR FEATURES")
print(f"Accuracy:          {accuracy_score(y_test, predictions):.4f}")
print(
    f"Precision:         "
    f"{precision_score(y_test, predictions, zero_division=0):.4f}"
)
print(
    f"Recall:            "
    f"{recall_score(y_test, predictions, zero_division=0):.4f}"
)
print(f"F1-score:           {f1_score(y_test, predictions, zero_division=0):.4f}")
print(f"ROC-AUC:            {roc_auc_score(y_test, probabilities):.4f}")
print(
    f"Average precision:  "
    f"{average_precision_score(y_test, probabilities):.4f}"
)

print("\nConfusion matrix (rows=true, columns=predicted):")
print(confusion_matrix(y_test, predictions, labels=[0, 1]))

print("\nClassification report:")
print(
    classification_report(
        y_test,
        predictions,
        labels=[0, 1],
        target_names=["Normal (0)", "Attack (1)"],
        zero_division=0
    )
)

print("\nDiagnostic test complete. No saved model was changed.")