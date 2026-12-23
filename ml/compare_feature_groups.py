import pandas as pd
import numpy as np

from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
)
from sklearn.model_selection import train_test_split

FILE = "dataset/subset0.csv"
CHUNK_SIZE = 50_000
SAMPLE_ROWS = 100_000
TEST_ROWS = 50_000
RANDOM_STATE = 42

TIMING_FEATURES = ["LPT", "SIT", "FPT", "STT"]
TARGET_COLUMNS = ["label", "category", "type"]


def load_sample(path, rows, seed):
    """Read a reproducible sample without loading the entire CSV."""
    chunks = []
    collected = 0

    for chunk in pd.read_csv(path, chunksize=CHUNK_SIZE):
        chunk = chunk.sample(
            frac=1,
            random_state=seed + collected
        )
        chunks.append(chunk)
        collected += len(chunk)

        if collected >= rows:
            break

    data = pd.concat(chunks, ignore_index=True)
    return data.sample(
        n=min(rows, len(data)),
        random_state=seed
    ).reset_index(drop=True)


print("Loading training sample from Subset0...")
train_data = load_sample(FILE, SAMPLE_ROWS, RANDOM_STATE)

print("Loading test sample from Subset1...")
test_data = load_sample(
    "dataset/subset1.csv", TEST_ROWS, RANDOM_STATE + 1
)

feature_columns = [
    c for c in train_data.columns
    if c not in TARGET_COLUMNS
]

# Ensure both subsets use the same feature columns.
feature_columns = [
    c for c in feature_columns if c in test_data.columns
]

for data in (train_data, test_data):
    data[feature_columns] = data[feature_columns].apply(
        pd.to_numeric, errors="coerce"
    )
    data[feature_columns] = data[feature_columns].replace(
        [np.inf, -np.inf], np.nan
    ).fillna(0)

X_train = train_data[feature_columns]
y_train = pd.to_numeric(train_data["label"]).astype(int)

X_test = test_data[feature_columns]
y_test = pd.to_numeric(test_data["label"]).astype(int)

# Remove timing features from the all-feature group if not present.
timing = [c for c in TIMING_FEATURES if c in feature_columns]
non_timing = [c for c in feature_columns if c not in timing]

groups = {
    "All features": feature_columns,
    "Without timing features": non_timing,
    "Timing features only": timing,
}

print(f"\nTraining rows: {len(X_train)}")
print(f"Testing rows: {len(X_test)}")
print(f"All features: {len(feature_columns)}")
print(f"Timing features: {timing}")

results = []

for group_name, columns in groups.items():
    if not columns:
        print(f"Skipping {group_name}: no features available.")
        continue

    print(f"\nEvaluating: {group_name}")

    model = RandomForestClassifier(
        n_estimators=50,
        max_depth=20,
        random_state=RANDOM_STATE,
        n_jobs=-1,
        class_weight="balanced",
    )

    model.fit(X_train[columns], y_train)

    predictions = model.predict(X_test[columns])
    probabilities = model.predict_proba(X_test[columns])[:, 1]

    tn, fp, fn, tp = confusion_matrix(
        y_test, predictions, labels=[0, 1]
    ).ravel()

    row = {
        "Experiment": group_name,
        "Features": len(columns),
        "Accuracy": accuracy_score(y_test, predictions),
        "Precision": precision_score(
            y_test, predictions, zero_division=0
        ),
        "Recall": recall_score(
            y_test, predictions, zero_division=0
        ),
        "F1": f1_score(
            y_test, predictions, zero_division=0
        ),
        "ROC_AUC": roc_auc_score(y_test, probabilities),
        "TN": tn,
        "FP": fp,
        "FN": fn,
        "TP": tp,
    }

    results.append(row)

    for metric, value in row.items():
        if isinstance(value, (float, np.floating)):
            print(f"{metric}: {value:.4f}")
        else:
            print(f"{metric}: {value}")

results_df = pd.DataFrame(results)
results_df.to_csv("feature_group_results.csv", index=False)

print("\n=== FEATURE-GROUP COMPARISON ===")
print(results_df.round(4).to_string(index=False))
print("\nSaved results to feature_group_results.csv")