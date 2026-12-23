
from pathlib import Path
import warnings

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
)

warnings.filterwarnings("ignore", category=RuntimeWarning)

ROOT = Path(__file__).resolve().parents[1]
DATASET_DIR = ROOT / "ml" / "dataset"

TARGET = "label"
EXCLUDED = {"label", "category", "type"}
SUSPICIOUS = {"FPT", "LPT", "STT", "SIT"}
CHUNK_SIZE = 200_000
SAMPLE_FRACTION = 0.01
SEED = 42


def load_sample(path):
    """Load a deterministic, memory-conscious sample from a CSV."""
    parts = []

    print(f"\nSampling: {path.name}")

    for i, chunk in enumerate(
        pd.read_csv(path, chunksize=CHUNK_SIZE, low_memory=False)
    ):
        if TARGET not in chunk.columns:
            raise ValueError(f"Missing target column '{TARGET}' in {path}")

        sampled = chunk.sample(
            frac=SAMPLE_FRACTION,
            random_state=SEED + i,
        )
        parts.append(sampled)
        print(f"\rChunks processed: {i + 1}", end="", flush=True)

    print()

    result = pd.concat(parts, ignore_index=True)
    result = result[result[TARGET].isin([0, 1])].copy()

    print(f"Sample rows: {len(result):,}")
    print("Label counts:")
    print(result[TARGET].value_counts().sort_index().to_string())

    return result


def prepare_features(df, columns):
    """Convert features to numeric and normalize invalid values."""
    result = df[columns].copy()

    for col in columns:
        result[col] = pd.to_numeric(result[col], errors="coerce")

    result = result.replace([np.inf, -np.inf], np.nan)
    return result


def evaluate_model(name, X_train, y_train, X_test, y_test):
    print(f"\n{'=' * 65}")
    print(name)
    print("=" * 65)

    # Fit preprocessing only on training data.
    imputer = SimpleImputer(strategy="median")

    X_train_ready = imputer.fit_transform(X_train)
    X_test_ready = imputer.transform(X_test)

    model = RandomForestClassifier(
        n_estimators=100,
        class_weight="balanced_subsample",
        random_state=SEED,
        n_jobs=-1,
    )

    model.fit(X_train_ready, y_train)

    predictions = model.predict(X_test_ready)
    probabilities = model.predict_proba(X_test_ready)[:, 1]

    print(f"Features used: {X_train.shape[1]}")
    print(f"Accuracy:          {accuracy_score(y_test, predictions):.6f}")
    print(
        "Balanced accuracy: "
        f"{balanced_accuracy_score(y_test, predictions):.6f}"
    )
    print(
        "Attack precision:  "
        f"{precision_score(y_test, predictions, zero_division=0):.6f}"
    )
    print(
        "Attack recall:     "
        f"{recall_score(y_test, predictions, zero_division=0):.6f}"
    )
    print(
        "Attack F1:         "
        f"{f1_score(y_test, predictions, zero_division=0):.6f}"
    )
    print(
        "Attack ROC-AUC:    "
        f"{roc_auc_score(y_test, probabilities):.6f}"
    )
    print(
        "Attack PR-AUC:     "
        f"{average_precision_score(y_test, probabilities):.6f}"
    )
    print("Confusion matrix [[TN, FP], [FN, TP]]:")
    print(confusion_matrix(y_test, predictions, labels=[0, 1]))

    return {
        "model": name,
        "features": X_train.shape[1],
        "accuracy": accuracy_score(y_test, predictions),
        "balanced_accuracy": balanced_accuracy_score(y_test, predictions),
        "precision": precision_score(
            y_test, predictions, zero_division=0
        ),
        "recall": recall_score(y_test, predictions, zero_division=0),
        "f1": f1_score(y_test, predictions, zero_division=0),
        "roc_auc": roc_auc_score(y_test, probabilities),
        "pr_auc": average_precision_score(y_test, probabilities),
    }


def main():
    train_path = DATASET_DIR / "subset0.csv"
    test_path = DATASET_DIR / "subset1.csv"

    if not train_path.exists() or not test_path.exists():
        raise FileNotFoundError(
            "Expected ml/dataset/subset0.csv and subset1.csv."
        )

    train_df = load_sample(train_path)
    test_df = load_sample(test_path)

    # Only use columns shared by both files. Never use target-related
    # category/type columns as model inputs.
    feature_columns = sorted(
        (set(train_df.columns) & set(test_df.columns)) - EXCLUDED
    )

    if not feature_columns:
        raise ValueError("No shared input features were found.")

    missing_suspicious = SUSPICIOUS - set(feature_columns)
    if missing_suspicious:
        print(
            "\nWarning: suspicious features not found:",
            sorted(missing_suspicious),
        )

    print(f"\nShared input features: {len(feature_columns)}")
    print("Suspicious features present:", sorted(SUSPICIOUS & set(feature_columns)))

    y_train = train_df[TARGET].astype(int)
    y_test = test_df[TARGET].astype(int)

    X_train_all = prepare_features(train_df, feature_columns)
    X_test_all = prepare_features(test_df, feature_columns)

    # Model A: all shared input features.
    results = [
        evaluate_model(
            "MODEL A — All shared input features",
            X_train_all,
            y_train,
            X_test_all,
            y_test,
        )
    ]

    # Model B: exclude the four suspicious features.
    reduced_columns = [
        col for col in feature_columns if col not in SUSPICIOUS
    ]

    X_train_reduced = X_train_all[reduced_columns]
    X_test_reduced = X_test_all[reduced_columns]

    results.append(
        evaluate_model(
            "MODEL B — Excluding FPT, LPT, STT, SIT",
            X_train_reduced,
            y_train,
            X_test_reduced,
            y_test,
        )
    )

    output_path = ROOT / "ml" / "suspicious_feature_comparison.csv"
    pd.DataFrame(results).to_csv(output_path, index=False)

    print(f"\nComparison saved to: {output_path}")
    print("\nImportant: these are sampled cross-subset results,")
    print("not proof of real-world generalization or leakage-free data.")


if __name__ == "__main__":
    main()