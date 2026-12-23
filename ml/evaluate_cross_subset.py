
from pathlib import Path

import numpy as np
import pandas as pd

from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    average_precision_score,
    roc_auc_score,
    classification_report,
    confusion_matrix,
)
from sklearn.pipeline import make_pipeline

BASE_DIR = Path(__file__).resolve().parent
DATASET_DIR = BASE_DIR / "dataset"

TRAIN_FILE = DATASET_DIR / "subset0.csv"
TEST_FILE = DATASET_DIR / "subset1.csv"

CHUNK_SIZE = 100_000
SAMPLE_FRACTION = 0.01
RANDOM_STATE = 42
TARGET_COLUMNS = ["label", "category", "type"]


def load_sample(file_path, seed_offset):
    """Load a reproducible, memory-conscious sample from a large CSV."""
    if not file_path.exists():
        raise FileNotFoundError(f"Dataset not found: {file_path}")

    samples = []

    print(f"\nReading: {file_path.name}")

    for chunk_number, chunk in enumerate(
        pd.read_csv(file_path, chunksize=CHUNK_SIZE, low_memory=False)
    ):
        # Different seed offsets avoid selecting the same row positions
        # from corresponding chunks in different files.
        sample = chunk.sample(
            frac=SAMPLE_FRACTION,
            random_state=RANDOM_STATE + seed_offset + chunk_number,
        )
        samples.append(sample)

        print(
            f"\rChunks processed: {chunk_number + 1}",
            end="",
            flush=True,
        )

    print()

    data = pd.concat(samples, ignore_index=True)

    if "label" not in data.columns:
        raise ValueError(f"'label' column missing in {file_path.name}")

    data["label"] = pd.to_numeric(data["label"], errors="coerce")
    data = data[data["label"].isin([0, 1])].copy()

    y = data["label"].astype("int8")

    # Exclude every known target column to prevent direct target leakage.
    X = data.drop(
        columns=TARGET_COLUMNS,
        errors="ignore",
    ).copy()

    # Convert input columns to numeric and handle invalid values.
    for column in X.columns:
        X[column] = pd.to_numeric(X[column], errors="coerce")

    X = X.replace([np.inf, -np.inf], np.nan)

    # Remove features containing no usable values in this sample.
    X = X.dropna(axis=1, how="all")

    print(f"Sample rows: {len(X):,}")
    print(f"Input features: {X.shape[1]}")
    print("Class distribution:")
    print(y.value_counts().sort_index().to_string())

    return X, y


def main():
    print("=" * 60)
    print("CyberSense - Cross-Subset Evaluation")
    print("=" * 60)

    X_train, y_train = load_sample(TRAIN_FILE, seed_offset=0)
    X_test, y_test = load_sample(TEST_FILE, seed_offset=100_000)

    # Keep only features available in both samples, in training order.
    common_features = [
        column for column in X_train.columns
        if column in X_test.columns
    ]

    if not common_features:
        raise ValueError("No common input features found.")

    X_train = X_train[common_features]
    X_test = X_test[common_features]

    print(f"\nCommon input features: {len(common_features)}")
    print(f"Training rows: {len(X_train):,}")
    print(f"Testing rows: {len(X_test):,}")

    if y_train.nunique() < 2 or y_test.nunique() < 2:
        raise ValueError(
            "Both samples must contain normal and attack rows."
        )

    model = make_pipeline(
        SimpleImputer(strategy="median"),
        RandomForestClassifier(
            n_estimators=100,
            class_weight="balanced_subsample",
            random_state=RANDOM_STATE,
            n_jobs=-1,
        ),
    )

    print("\nTraining on subset0.csv...")
    model.fit(X_train, y_train)

    print("Testing on subset1.csv...")
    predictions = model.predict(X_test)
    probabilities = model.predict_proba(X_test)[:, 1]

    print("\n" + "=" * 60)
    print("CROSS-SUBSET TEST RESULTS")
    print("=" * 60)

    print(f"Accuracy:          {accuracy_score(y_test, predictions):.4f}")
    print(
        "Balanced accuracy: "
        f"{balanced_accuracy_score(y_test, predictions):.4f}"
    )
    print(
        "Attack PR-AUC:     "
        f"{average_precision_score(y_test, probabilities):.4f}"
    )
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

    print(
        "\nInterpretation: compare these results with the random-split "
        "results. This test is stronger, but it does not by itself prove "
        "independence or real-world generalization."
    )


if __name__ == "__main__":
    main()