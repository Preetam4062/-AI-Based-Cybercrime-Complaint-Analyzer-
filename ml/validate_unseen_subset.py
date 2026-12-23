
import pandas as pd
import numpy as np

from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    balanced_accuracy_score,
    average_precision_score,
    roc_auc_score,
    classification_report,
    confusion_matrix,
)

# ============================================================
# CYBERSENSE: HELD-OUT SUBSET VALIDATION
#
# Training: Subset0, Subset1, Subset2
# Testing:  Subset3 only
#
# The existing saved models are NOT modified.
# ============================================================

DATASET_DIR = "dataset"
TRAIN_FILES = [
    f"{DATASET_DIR}/Subset0.csv",
    f"{DATASET_DIR}/Subset1.csv",
    f"{DATASET_DIR}/Subset2.csv",
]
TEST_FILE = f"{DATASET_DIR}/Subset3.csv"

SAMPLES_PER_TRAIN_FILE = 25_000
TEST_ROWS = 50_000
CHUNK_SIZE = 10_000

TARGET_COLUMNS = ["label", "category", "type"]

print("=" * 70)
print("CYBERSENSE - HELD-OUT SUBSET VALIDATION")
print("=" * 70)


# ------------------------------------------------------------
# 1. Read the first requested number of valid rows
# ------------------------------------------------------------

def read_valid_rows(path, requested_rows):
    print(f"\nReading: {path}")

    chunks = []
    rows_collected = 0

    try:
        reader = pd.read_csv(
            path,
            chunksize=CHUNK_SIZE,
            low_memory=False,
        )

        for chunk in reader:
            chunk = chunk.replace([np.inf, -np.inf], np.nan)
            chunk = chunk.dropna()

            remaining = requested_rows - rows_collected

            if remaining <= 0:
                break

            selected = chunk.iloc[:remaining].copy()

            if not selected.empty:
                chunks.append(selected)
                rows_collected += len(selected)

            print(f"Valid rows collected: {rows_collected:,}")

            if rows_collected >= requested_rows:
                break

    except FileNotFoundError:
        print(f"\nERROR: File not found: {path}")
        raise SystemExit(1)

    if rows_collected < requested_rows:
        print(
            f"\nERROR: Requested {requested_rows:,} valid rows "
            f"but found only {rows_collected:,} in {path}"
        )
        raise SystemExit(1)

    result = pd.concat(chunks, ignore_index=True)
    print(f"Prepared rows: {len(result):,}")

    return result


# ------------------------------------------------------------
# 2. Load training data from Subsets 0, 1 and 2 only
# ------------------------------------------------------------

print("\nSTEP 1: Preparing training data")

training_samples = []

for path in TRAIN_FILES:
    sample = read_valid_rows(path, SAMPLES_PER_TRAIN_FILE)

    missing = set(TARGET_COLUMNS) - set(sample.columns)

    if missing:
        print(f"ERROR: Missing target columns in {path}: {missing}")
        raise SystemExit(1)

    training_samples.append(sample)

train_df = pd.concat(training_samples, ignore_index=True)
del training_samples

# Release the original combined dataframe after feature preparation.
print("\nTotal training records:", f"{len(train_df):,}")

# ------------------------------------------------------------
# 3. Load validation data from Subset3 only
# ------------------------------------------------------------

print("\nSTEP 2: Preparing completely held-out subset")

test_df = read_valid_rows(TEST_FILE, TEST_ROWS)

missing = set(TARGET_COLUMNS) - set(test_df.columns)

if missing:
    print(f"ERROR: Missing target columns in test data: {missing}")
    raise SystemExit(1)

print("\nTest records:", f"{len(test_df):,}")


# ------------------------------------------------------------
# 4. Verify compatible feature schemas
# ------------------------------------------------------------

print("\nSTEP 3: Checking feature columns")

X_train = train_df.drop(columns=TARGET_COLUMNS).copy()
X_test = test_df.drop(columns=TARGET_COLUMNS).copy()

if set(X_train.columns) != set(X_test.columns):
    missing_from_test = sorted(set(X_train.columns) - set(X_test.columns))
    extra_in_test = sorted(set(X_test.columns) - set(X_train.columns))

    print("ERROR: Training and test feature columns do not match.")
    print("Missing from test:", missing_from_test)
    print("Extra in test:", extra_in_test)
    raise SystemExit(1)

# Make feature order identical in both datasets.
X_test = X_test.reindex(columns=X_train.columns)

# Match the numeric conversion and missing-value handling
# used in the existing training scripts.
X_train = X_train.apply(pd.to_numeric, errors="coerce")
X_test = X_test.apply(pd.to_numeric, errors="coerce")

X_train = X_train.replace([np.inf, -np.inf], np.nan).fillna(0)
X_test = X_test.replace([np.inf, -np.inf], np.nan).fillna(0)

y_train = pd.to_numeric(train_df["label"], errors="coerce")
y_test = pd.to_numeric(test_df["label"], errors="coerce")

if y_train.isna().any() or y_test.isna().any():
    print("ERROR: Invalid target labels detected.")
    raise SystemExit(1)

if set(y_train.unique()) != {0, 1}:
    print("ERROR: Training data must contain both labels 0 and 1.")
    print(y_train.value_counts().to_string())
    raise SystemExit(1)

if not set(y_test.unique()).issubset({0, 1}):
    print("ERROR: Unexpected labels found in test data.")
    print(y_test.value_counts().to_string())
    raise SystemExit(1)

print("Features:", X_train.shape[1])
print("\nTraining class distribution:")
print(y_train.value_counts().sort_index().to_string())

print("\nHeld-out test class distribution:")
print(y_test.value_counts().sort_index().to_string())


# ------------------------------------------------------------
# 5. Train a fresh Random Forest
# ------------------------------------------------------------

print("\nSTEP 4: Training experimental model")
print("Training on Subsets 0, 1 and 2 only.")

model = RandomForestClassifier(
    n_estimators=100,
    max_depth=20,
    random_state=42,
    n_jobs=-1,
    class_weight="balanced",
)

model.fit(X_train, y_train)

print("Training completed.")


# ------------------------------------------------------------
# 6. Screen for exact feature-vector overlap
# ------------------------------------------------------------

print("\nSTEP 5: Checking train/test feature overlap")

train_hashes = pd.util.hash_pandas_object(
    X_train,
    index=False,
)

test_hashes = pd.util.hash_pandas_object(
    X_test,
    index=False,
)

seen_hashes = set(train_hashes.tolist())
overlap_mask = test_hashes.isin(seen_hashes).to_numpy()

overlap_count = int(overlap_mask.sum())

print("Test records:", f"{len(X_test):,}")
print("Records whose feature vector also occurs in training:",
      f"{overlap_count:,}")
print("Records with no matching training feature vector:",
      f"{int((~overlap_mask).sum()):,}")

print(
    "Note: Hash overlap is a practical duplicate screen, "
    "not proof of semantic independence."
)


# ------------------------------------------------------------
# 7. Evaluate on both the full subset and unseen feature vectors
# ------------------------------------------------------------

def evaluate(name, X_eval, y_eval):
    print("\n" + "=" * 70)
    print(name)
    print("=" * 70)

    if len(X_eval) == 0:
        print("No rows available for evaluation.")
        return

    print("Rows:", f"{len(X_eval):,}")

    if y_eval.nunique() < 2:
        print("WARNING: Test data contains only one class.")

    predictions = model.predict(X_eval)

    print(f"Accuracy          : {accuracy_score(y_eval, predictions):.6f}")
    print(
        f"Precision         : "
        f"{precision_score(y_eval, predictions, zero_division=0):.6f}"
    )
    print(
        f"Recall            : "
        f"{recall_score(y_eval, predictions, zero_division=0):.6f}"
    )
    print(
        f"F1 Score          : "
        f"{f1_score(y_eval, predictions, zero_division=0):.6f}"
    )
    print(
        f"Balanced Accuracy : "
        f"{balanced_accuracy_score(y_eval, predictions):.6f}"
    )

    if y_eval.nunique() == 2:
        attack_index = list(model.classes_).index(1)

        probabilities = model.predict_proba(X_eval)[:, attack_index]

        print(f"ROC-AUC           : {roc_auc_score(y_eval, probabilities):.6f}")
        print(
            f"Average Precision : "
            f"{average_precision_score(y_eval, probabilities):.6f}"
        )

    print("\nClassification report:")
    print(
        classification_report(
            y_eval,
            predictions,
            labels=[0, 1],
            target_names=["Normal (0)", "Attack (1)"],
            zero_division=0,
        )
    )

    print("Confusion matrix:")
    print(confusion_matrix(y_eval, predictions, labels=[0, 1]))


evaluate(
    "RESULT A: ALL HELD-OUT SUBSET3 RECORDS",
    X_test,
    y_test,
)

unseen_mask = ~overlap_mask

evaluate(
    "RESULT B: SUBSET3 RECORDS WITHOUT MATCHING TRAINING VECTORS",
    X_test.iloc[unseen_mask],
    y_test.iloc[unseen_mask],
)

print("\n" + "=" * 70)
print("HELD-OUT SUBSET VALIDATION COMPLETED")
print("The pre-existing model files were not overwritten.")
print("=" * 70)