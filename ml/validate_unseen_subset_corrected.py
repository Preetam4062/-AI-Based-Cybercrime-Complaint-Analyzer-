import gc
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    balanced_accuracy_score, roc_auc_score,
    average_precision_score, confusion_matrix,
)

DATA = Path("dataset")
TRAIN_FILES = [DATA / f"subset{i}.csv" for i in range(3)]
TEST_FILE = DATA / "subset3.csv"

TRAIN_ROWS_PER_FILE = 25_000
TEST_ROWS = 50_000
CHUNK_SIZE = 10_000
SEED = 42

TARGETS = {"label", "category", "type"}
TIMING = {"FPT", "SIT", "LPT", "STT"}
OUTPUT = Path("heldout_subset_validation_corrected.csv")


def sample_entire_file(path, requested, seed):
    """Keep a uniform random sample while scanning the entire CSV."""
    print(f"\nScanning complete file: {path}", flush=True)

    if not path.exists():
        raise FileNotFoundError(f"Dataset file not found: {path}")

    rng = np.random.default_rng(seed)
    sample = pd.DataFrame()
    rows_seen = 0
    reader = pd.read_csv(path, chunksize=CHUNK_SIZE, low_memory=False)

    for chunk in reader:
        rows_seen += len(chunk)

        if "label" not in chunk.columns:
            raise ValueError(f"'label' column missing in {path}")

        # Keep labelled records; missing feature values are handled later.
        chunk = chunk.loc[chunk["label"].notna()].copy()
        if chunk.empty:
            continue

        keys = rng.random(len(chunk))
        chunk["__sampling_key__"] = keys

        sample = pd.concat([sample, chunk], ignore_index=True)
        sample = sample.nsmallest(requested, "__sampling_key__")
        sample = sample.reset_index(drop=True)

        if rows_seen % 500_000 < CHUNK_SIZE:
            print(f"Rows scanned: {rows_seen:,}", flush=True)

    sample = sample.drop(columns="__sampling_key__")
    if len(sample) < requested:
        raise ValueError(
            f"{path}: requested {requested:,} rows, got {len(sample):,}"
        )

    sample = sample.reset_index(drop=True)
    sample["label"] = pd.to_numeric(sample["label"], errors="raise")

    print(f"Sample selected: {len(sample):,}")
    print("Label counts (0=Attack, 1=Normal):")
    print(sample["label"].value_counts().sort_index().to_string())

    return sample


def prepare_features(df, columns=None):
    X = df.drop(columns=list(TARGETS), errors="ignore")

    if columns is not None:
        X = X.reindex(columns=columns)

    X = X.apply(pd.to_numeric, errors="coerce")
    X = X.replace([np.inf, -np.inf], np.nan).fillna(0)
    return X.astype(np.float32)


def evaluate(name, model, X, y):
    pred = model.predict(X)
    cm = confusion_matrix(y, pred, labels=[0, 1])

    # Rows=true labels [Attack, Normal]; columns=predicted [Attack, Normal].
    attack_tp, attack_fn, normal_fp, normal_tn = cm.ravel()

    scores = model.predict_proba(X)[:, list(model.classes_).index(0)]

    result = {
        "Experiment": name,
        "Rows": len(y),
        "Features": X.shape[1],
        "Accuracy": accuracy_score(y, pred),
        "Attack_Precision": precision_score(
            y, pred, pos_label=0, zero_division=0
        ),
        "Attack_Recall": recall_score(
            y, pred, pos_label=0, zero_division=0
        ),
        "Attack_F1": f1_score(y, pred, pos_label=0, zero_division=0),
        "Balanced_Accuracy": balanced_accuracy_score(y, pred),
        "Attack_ROC_AUC": roc_auc_score((y == 0).astype(int), scores),
        "Attack_Average_Precision": average_precision_score(
            (y == 0).astype(int), scores
        ),
        "Attack_TP": int(attack_tp),
        "Attack_FN": int(attack_fn),
        "Normal_FP": int(normal_fp),
        "Normal_TN": int(normal_tn),
    }

    print(f"\n{'=' * 65}\n{name}\n{'=' * 65}")
    for key, value in result.items():
        if key != "Experiment":
            print(f"{key:26}: {value}")

    print("Confusion matrix (rows=true, columns=predicted; labels 0,1):")
    print(cm)
    return result


def main():
    print("=" * 65)
    print("CYBERSENSE: CORRECTED HELD-OUT SUBSET VALIDATION")
    print("Training: subsets 0, 1, 2 | Testing: subset 3")
    print("Label 0 = Attack | Label 1 = Normal")
    print("Existing scripts, models and results will not be overwritten.")
    print("=" * 65)

    training_parts = []
    for i, path in enumerate(TRAIN_FILES):
        training_parts.append(
            sample_entire_file(path, TRAIN_ROWS_PER_FILE, SEED + i)
        )

    train_df = pd.concat(training_parts, ignore_index=True)
    del training_parts
    gc.collect()

    test_df = sample_entire_file(TEST_FILE, TEST_ROWS, SEED + 100)

    train_labels = pd.to_numeric(train_df["label"], errors="raise")
    test_labels = pd.to_numeric(test_df["label"], errors="raise")

    if not set(train_labels.unique()).issubset({0, 1}):
        raise ValueError("Unexpected training labels; expected only 0 and 1.")
    if set(train_labels.unique()) != {0, 1}:
        raise ValueError("Training sample must contain both classes.")
    if not set(test_labels.unique()).issubset({0, 1}):
        raise ValueError("Unexpected test labels; expected only 0 and 1.")
    if test_labels.nunique() != 2:
        raise ValueError("Test sample must contain both classes.")

    feature_columns = [
        c for c in train_df.columns if c not in TARGETS
    ]
    if set(feature_columns) != {
        c for c in test_df.columns if c not in TARGETS
    }:
        raise ValueError("Training and test feature columns do not match.")

    # Use exactly the same column order for training and testing.
    X_train_all = prepare_features(train_df, feature_columns)
    X_test_all = prepare_features(test_df, feature_columns)
    y_train = train_labels.astype(int)
    y_test = test_labels.astype(int)

    del train_df, test_df
    gc.collect()

    timing_present = [c for c in TIMING if c in feature_columns]
    if set(timing_present) != TIMING:
        raise ValueError(
            f"Expected all four timing features; found {timing_present}"
        )

    no_timing_columns = [
        c for c in feature_columns if c not in TIMING
    ]
    X_train_no_time = X_train_all[no_timing_columns]
    X_test_no_time = X_test_all[no_timing_columns]

    print(f"\nTraining rows: {len(y_train):,}")
    print(f"Testing rows:  {len(y_test):,}")
    print(f"All features: {X_train_all.shape[1]}")
    print(f"Without timing features: {X_train_no_time.shape[1]}")

    results = []

    for name, Xtr, Xte in [
        ("All features", X_train_all, X_test_all),
        ("Without timing features", X_train_no_time, X_test_no_time),
    ]:
        print(f"\nTraining model: {name}", flush=True)
        model = RandomForestClassifier(
            n_estimators=50,
            max_depth=20,
            random_state=SEED,
            n_jobs=-1,
            class_weight="balanced",
        )
        model.fit(Xtr, y_train)
        results.append(evaluate(name, model, Xte, y_test))
        del model
        gc.collect()

    # Duplicate-vector screen using non-timing features.
    # This is a screening check, not proof of independent records.
    print("\nChecking non-timing feature-vector overlap...", flush=True)
    train_hashes = pd.util.hash_pandas_object(
        X_train_no_time, index=False
    )
    test_hashes = pd.util.hash_pandas_object(
        X_test_no_time, index=False
    )
    seen = set(train_hashes.tolist())
    unseen_mask = ~test_hashes.isin(seen).to_numpy()

    print(f"Test vectors: {len(test_hashes):,}")
    print(f"Matching training vectors: {(~unseen_mask).sum():,}")
    print(f"No matching training vector: {unseen_mask.sum():,}")

    if unseen_mask.any():
        print(
            "\nEvaluating non-timing model on records without a matching "
            "training vector...",
            flush=True,
        )
        model = RandomForestClassifier(
            n_estimators=50,
            max_depth=20,
            random_state=SEED,
            n_jobs=-1,
            class_weight="balanced",
        )
        model.fit(X_train_no_time, y_train)
        results.append(
            evaluate(
                "Without timing - unmatched vectors only",
                model,
                X_test_no_time.iloc[unseen_mask],
                y_test.iloc[unseen_mask],
            )
        )
        del model
        gc.collect()

    pd.DataFrame(results).to_csv(OUTPUT, index=False)
    print(f"\nSaved results to: {OUTPUT}")
    print("Existing result files and saved models were not modified.")


if __name__ == "__main__":
    main()
