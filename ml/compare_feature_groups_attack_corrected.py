import gc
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
)

# CyberSense: corrected attack-focused feature comparison.
# label 0 = Attack; label 1 = Normal.
# Existing scripts, datasets, and results are not overwritten.

DATASET_DIR = Path("dataset")
TRAIN_FILE = DATASET_DIR / "subset0.csv"
TEST_FILE = DATASET_DIR / "subset1.csv"

TRAIN_ROWS = 100_000
TEST_ROWS = 50_000
CHUNK_SIZE = 25_000
RANDOM_STATE = 42

TIMING_FEATURES = ["FPT", "SIT", "LPT", "STT"]
TARGET_COLUMNS = ["label", "category", "type"]
OUTPUT_FILE = Path("feature_group_results_attack_corrected.csv")


def uniform_sample(path, sample_size, seed):
    """Select rows across the complete file using random priorities."""
    print(f"\nSampling across the complete file: {path}", flush=True)

    rng = np.random.default_rng(seed)
    sample = None
    rows_seen = 0

    for chunk in pd.read_csv(path, chunksize=CHUNK_SIZE):
        missing = set(TARGET_COLUMNS) - set(chunk.columns)
        if missing:
            raise ValueError(f"{path} is missing columns: {sorted(missing)}")

        # Keep rows with valid target columns; features are cleaned later.
        chunk = chunk.dropna(subset=TARGET_COLUMNS).copy()
        if chunk.empty:
            continue

        chunk["_sample_key"] = rng.random(len(chunk))
        rows_seen += len(chunk)

        if sample is None:
            sample = chunk
        else:
            sample = pd.concat([sample, chunk], ignore_index=True)

        # Keeping the smallest random priorities gives a uniform sample.
        sample = sample.nsmallest(sample_size, "_sample_key").copy()

        if rows_seen % 500_000 < CHUNK_SIZE:
            print(f"Rows scanned: {rows_seen:,}", flush=True)

        del chunk

    if sample is None or len(sample) < sample_size:
        raise ValueError(
            f"Only {0 if sample is None else len(sample):,} valid rows "
            f"found in {path}; requested {sample_size:,}."
        )

    sample = sample.drop(columns="_sample_key").reset_index(drop=True)
    print(f"Sample selected: {len(sample):,} rows")
    print("Sample label counts:")
    print(sample["label"].value_counts().sort_index().to_string())

    return sample


def prepare_data(data, feature_columns):
    X = data[feature_columns].copy()

    for col in X.columns:
        X[col] = pd.to_numeric(X[col], errors="coerce")

    X = X.replace([np.inf, -np.inf], np.nan).fillna(0)
    y = pd.to_numeric(data["label"], errors="raise").astype(int)

    if not set(y.unique()).issubset({0, 1}):
        raise ValueError(f"Unexpected labels: {sorted(y.unique())}")

    return X, y


print("=" * 72)
print("CYBERSENSE — CORRECTED ATTACK-FOCUSED FEATURE COMPARISON")
print("=" * 72)
print("Positive class: label 0 = Attack")
print("Training subset: subset0.csv")
print("Testing subset:  subset1.csv")
print("Existing result files will not be overwritten.")

train_data = uniform_sample(TRAIN_FILE, TRAIN_ROWS, RANDOM_STATE)
test_data = uniform_sample(TEST_FILE, TEST_ROWS, RANDOM_STATE + 1)

feature_columns = [
    col for col in train_data.columns
    if col not in TARGET_COLUMNS
    and col in test_data.columns
]

if not feature_columns:
    raise ValueError("No shared feature columns were found.")

timing = [col for col in TIMING_FEATURES if col in feature_columns]
non_timing = [col for col in feature_columns if col not in timing]

if len(timing) != 4:
    print(f"WARNING: Expected four timing features; found {timing}")

X_train, y_train = prepare_data(train_data, feature_columns)
X_test, y_test = prepare_data(test_data, feature_columns)

del train_data, test_data
gc.collect()

if set(y_train.unique()) != {0, 1}:
    raise ValueError("Training sample must contain both classes.")
if set(y_test.unique()) != {0, 1}:
    raise ValueError("Test sample must contain both classes.")

groups = {
    "All features": feature_columns,
    "Without timing features": non_timing,
    "Timing features only": timing,
}

print(f"\nTraining rows: {len(X_train):,}")
print(f"Testing rows: {len(X_test):,}")
print(f"Total features: {len(feature_columns)}")
print(f"Timing features: {timing}")
print("\nTest class counts:")
print(y_test.value_counts().sort_index().to_string())

results = []

for group_name, columns in groups.items():
    if not columns:
        print(f"Skipping {group_name}: no features.")
        continue

    print("\n" + "=" * 72)
    print(f"EXPERIMENT: {group_name}")
    print("=" * 72)

    model = RandomForestClassifier(
        n_estimators=50,
        max_depth=20,
        random_state=RANDOM_STATE,
        n_jobs=-1,
        class_weight="balanced",
    )

    model.fit(X_train[columns], y_train)

    predictions = model.predict(X_test[columns])

    # Explicitly obtain probability for label 0 (Attack).
    attack_index = list(model.classes_).index(0)
    attack_probabilities = model.predict_proba(X_test[columns])[
        :, attack_index
    ]

    # sklearn's binary metrics treat label 0 as positive here.
    attack_precision = precision_score(
        y_test, predictions, pos_label=0, zero_division=0
    )
    attack_recall = recall_score(
        y_test, predictions, pos_label=0, zero_division=0
    )
    attack_f1 = f1_score(
        y_test, predictions, pos_label=0, zero_division=0
    )

    # Confusion matrix layout for labels [0, 1]:
    # [[Attack predicted Attack, Attack predicted Normal],
    #  [Normal predicted Attack, Normal predicted Normal]]
    cm = confusion_matrix(y_test, predictions, labels=[0, 1])
    tp_attack, fn_attack, fp_attack, tn_attack = cm.ravel()

    row = {
        "Experiment": group_name,
        "Features": len(columns),
        "Accuracy": accuracy_score(y_test, predictions),
        "Attack_Precision": attack_precision,
        "Attack_Recall": attack_recall,
        "Attack_F1": attack_f1,
        "Attack_ROC_AUC": roc_auc_score(
            (y_test == 0).astype(int), attack_probabilities
        ),
        "Attack_Average_Precision": average_precision_score(
            (y_test == 0).astype(int), attack_probabilities
        ),
        "Attack_TP": int(tp_attack),
        "Attack_FN": int(fn_attack),
        "Normal_FP": int(fp_attack),
        "Normal_TN": int(tn_attack),
    }

    results.append(row)

    for metric, value in row.items():
        if isinstance(value, (float, np.floating)):
            print(f"{metric}: {value:.6f}")
        else:
            print(f"{metric}: {value}")

    print("\nConfusion matrix (rows=true, columns=predicted; labels 0, 1):")
    print(cm)

    del model, predictions, attack_probabilities
    gc.collect()

results_df = pd.DataFrame(results)
results_df.to_csv(OUTPUT_FILE, index=False)

print("\n" + "=" * 72)
print("FINAL COMPARISON")
print("=" * 72)
print(results_df.round(5).to_string(index=False))
print(f"\nSaved new results to: {OUTPUT_FILE}")
print("Original feature_group_results.csv was not modified.")
print("=" * 72)
