
import pandas as pd
import numpy as np

from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
)

RANDOM_STATE = 42
CHUNK_SIZE = 50_000
TIMING_FEATURES = ["LPT", "SIT", "FPT", "STT"]
TARGET_COLUMNS = ["label", "category", "type"]
THRESHOLDS = [0.30, 0.40, 0.50, 0.60, 0.70]


def load_sample(path, rows, seed):
    chunks = []
    collected = 0

    for chunk in pd.read_csv(path, chunksize=CHUNK_SIZE):
        chunk = chunk.sample(
            frac=1, random_state=seed + collected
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


def get_metrics(y_true, probabilities, threshold):
    predictions = (probabilities >= threshold).astype(int)

    tn, fp, fn, tp = confusion_matrix(
        y_true, predictions, labels=[0, 1]
    ).ravel()

    return {
        "Threshold": threshold,
        "Accuracy": accuracy_score(y_true, predictions),
        "Precision": precision_score(
            y_true, predictions, zero_division=0
        ),
        "Recall": recall_score(
            y_true, predictions, zero_division=0
        ),
        "F1": f1_score(
            y_true, predictions, zero_division=0
        ),
        "ROC_AUC": roc_auc_score(y_true, probabilities),
        "TN": tn,
        "FP": fp,
        "FN": fn,
        "TP": tp,
    }


print("Loading Subset0 training sample...")
train_data = load_sample(
    "dataset/subset0.csv", 100_000, RANDOM_STATE
)

print("Loading Subset1 test sample...")
test_data = load_sample(
    "dataset/subset1.csv", 50_000, RANDOM_STATE + 1
)

features = [
    c for c in train_data.columns
    if c not in TARGET_COLUMNS
    and c not in TIMING_FEATURES
    and c in test_data.columns
]

for data in [train_data, test_data]:
    data[features] = data[features].apply(
        pd.to_numeric, errors="coerce"
    )
    data[features] = data[features].replace(
        [np.inf, -np.inf], np.nan
    ).fillna(0)

X = train_data[features]
y = pd.to_numeric(train_data["label"]).astype(int)

X_test = test_data[features]
y_test = pd.to_numeric(test_data["label"]).astype(int)

X_train, X_val, y_train, y_val = train_test_split(
    X, y,
    test_size=0.20,
    random_state=RANDOM_STATE,
    stratify=y
)

print(f"\nFeatures used: {len(features)}")
print(f"Training rows: {len(X_train)}")
print(f"Validation rows: {len(X_val)}")
print(f"Independent-subset test rows: {len(X_test)}")

model = RandomForestClassifier(
    n_estimators=50,
    max_depth=20,
    random_state=RANDOM_STATE,
    n_jobs=-1,
    class_weight="balanced"
)

print("\nTraining Random Forest...")
model.fit(X_train, y_train)

print("Calculating validation probabilities...")
val_probabilities = model.predict_proba(X_val)[:, 1]

validation_results = pd.DataFrame([
    get_metrics(y_val, val_probabilities, t)
    for t in THRESHOLDS
])

print("\n=== VALIDATION THRESHOLD RESULTS ===")
print(validation_results.round(4).to_string(index=False))

# Select threshold using validation F1, not the test set.
best_row = validation_results.loc[
    validation_results["F1"].idxmax()
]
best_threshold = float(best_row["Threshold"])

print(f"\nSelected threshold from validation: {best_threshold:.2f}")

print("\nCalculating test probabilities...")
test_probabilities = model.predict_proba(X_test)[:, 1]

test_results = pd.DataFrame([
    get_metrics(y_test, test_probabilities, t)
    for t in THRESHOLDS
])

print("\n=== TEST THRESHOLD COMPARISON ===")
print(test_results.round(4).to_string(index=False))

best_test_result = get_metrics(
    y_test, test_probabilities, best_threshold
)

print("\n=== FINAL TEST RESULT AT VALIDATION-SELECTED THRESHOLD ===")
for key, value in best_test_result.items():
    if isinstance(value, (float, np.floating)):
        print(f"{key}: {value:.4f}")
    else:
        print(f"{key}: {value}")

validation_results.to_csv(
    "threshold_validation_results.csv", index=False
)
test_results.to_csv(
    "threshold_test_results.csv", index=False
)

print("\nSaved:")
print("threshold_validation_results.csv")
print("threshold_test_results.csv")