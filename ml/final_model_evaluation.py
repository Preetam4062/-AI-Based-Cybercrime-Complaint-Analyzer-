from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
    ConfusionMatrixDisplay,
    precision_recall_curve,
    roc_curve,
)


# ============================================================
# CONFIGURATION
# ============================================================

BASE_DIR = Path(__file__).resolve().parent
DATASET_DIR = BASE_DIR / "dataset"
FIGURES_DIR = BASE_DIR.parent / "research_figures"

FIGURES_DIR.mkdir(parents=True, exist_ok=True)

TOTAL_ROWS = 8_711_901
CHUNK_SIZE = 50_000

TRAIN_SAMPLE_SIZE = 100_000
TEST_SAMPLE_SIZE = 200_000

RANDOM_STATE = 42
THRESHOLDS = [0.30, 0.40, 0.50, 0.60, 0.70]

TIMING_FEATURES = ["LPT", "SIT", "FPT", "STT"]
TARGET_COLUMNS = ["label", "category", "type"]


# ============================================================
# EXACT-SIZE SAMPLING ACROSS A LARGE CSV
# ============================================================

def sample_across_file(file_path, wanted, random_state):
    """
    Randomly sample exactly 'wanted' rows across the CSV.

    Rows are allocated proportionally across chunks. This avoids
    the under-sampling problem caused by independently applying
    a sampling fraction to every chunk.
    """

    if not file_path.exists():
        raise FileNotFoundError(f"Dataset not found: {file_path}")

    if wanted > TOTAL_ROWS:
        raise ValueError(
            f"Requested {wanted:,} rows, but the dataset is "
            f"expected to contain {TOTAL_ROWS:,} rows."
        )

    rng = np.random.default_rng(random_state)

    selected_chunks = []
    rows_seen = 0
    rows_selected = 0

    print(f"Sampling {wanted:,} rows from {file_path.name}...")

    for chunk in pd.read_csv(file_path, chunksize=CHUNK_SIZE):
        chunk_length = len(chunk)
        rows_seen += chunk_length

        # Proportional cumulative quota. The final quota reaches
        # exactly 'wanted' when the expected dataset is fully read.
        target_cumulative = min(
            wanted,
            int(round(wanted * rows_seen / TOTAL_ROWS))
        )

        rows_to_take = target_cumulative - rows_selected

        if rows_to_take > 0:
            if rows_to_take > chunk_length:
                raise ValueError(
                    "Sampling quota exceeds the current chunk. "
                    "Check TOTAL_ROWS against the actual dataset size."
                )

            seed = int(rng.integers(0, 2**32 - 1))

            sampled_chunk = chunk.sample(
                n=rows_to_take,
                random_state=seed
            )

            selected_chunks.append(sampled_chunk)
            rows_selected += len(sampled_chunk)

    if rows_seen != TOTAL_ROWS:
        raise ValueError(
            f"Expected {TOTAL_ROWS:,} rows in {file_path.name}, "
            f"but read {rows_seen:,}. Update TOTAL_ROWS to the "
            "actual CSV row count before continuing."
        )

    if rows_selected != wanted:
        raise ValueError(
            f"Expected exactly {wanted:,} sampled rows, "
            f"but obtained {rows_selected:,}."
        )

    result = pd.concat(selected_chunks, ignore_index=True)

    print(f"Successfully sampled exactly {len(result):,} rows.")

    return result


# ============================================================
# DATA PREPARATION
# ============================================================

def prepare_data(df):
    """Prepare numeric features and binary labels."""

    if "label" not in df.columns:
        raise ValueError("The dataset does not contain a 'label' column.")

    df = df.copy()

    df["label"] = pd.to_numeric(df["label"], errors="coerce")
    df = df.dropna(subset=["label"])

    y = df["label"].astype(int)

    if not set(y.unique()).issubset({0, 1}):
        raise ValueError(
            "Expected binary labels 0 and 1. "
            f"Found labels: {sorted(y.unique().tolist())}"
        )

    # Remove target-related columns and suspicious timing features.
    excluded_columns = set(TARGET_COLUMNS + TIMING_FEATURES)

    feature_columns = [
        column
        for column in df.columns
        if column not in excluded_columns
    ]

    X = df[feature_columns].copy()

    # Convert features to numeric values.
    for column in X.columns:
        X[column] = pd.to_numeric(X[column], errors="coerce")

    X = X.replace([np.inf, -np.inf], np.nan).fillna(0)

    print(f"Rows: {len(df):,}")
    print(f"Features used: {X.shape[1]}")
    print(f"Normal records (0): {(y == 0).sum():,}")
    print(f"Attack records (1): {(y == 1).sum():,}")

    return X, y


# ============================================================
# EVALUATION METRICS
# ============================================================

def calculate_metrics(y_true, probabilities, threshold):
    predictions = (probabilities >= threshold).astype(int)

    tn, fp, fn, tp = confusion_matrix(
        y_true,
        predictions,
        labels=[0, 1]
    ).ravel()

    return {
        "threshold": threshold,
        "accuracy": accuracy_score(y_true, predictions),
        "precision": precision_score(
            y_true, predictions, zero_division=0
        ),
        "recall": recall_score(
            y_true, predictions, zero_division=0
        ),
        "f1_score": f1_score(
            y_true, predictions, zero_division=0
        ),
        "roc_auc": roc_auc_score(y_true, probabilities),
        "average_precision": average_precision_score(
            y_true, probabilities
        ),
        "TN": int(tn),
        "FP": int(fp),
        "FN": int(fn),
        "TP": int(tp),
    }


# ============================================================
# GRAPH 1: CONFUSION MATRIX
# ============================================================

def save_confusion_matrix(y_true, predictions):
    cm = confusion_matrix(y_true, predictions, labels=[0, 1])

    display = ConfusionMatrixDisplay(
        confusion_matrix=cm,
        display_labels=["Normal", "Attack"]
    )

    fig, ax = plt.subplots(figsize=(7, 6))

    display.plot(
        ax=ax,
        cmap="Blues",
        values_format="d",
        colorbar=False
    )

    ax.set_title("Final Random Forest Confusion Matrix")
    fig.tight_layout()

    output_path = FIGURES_DIR / "final_confusion_matrix.png"
    fig.savefig(output_path, dpi=300, bbox_inches="tight")
    plt.close(fig)

    print(f"Saved graph: {output_path}")


# ============================================================
# GRAPH 2: PRECISION-RECALL CURVE
# ============================================================

def save_precision_recall_curve(y_true, probabilities):
    precision, recall, _ = precision_recall_curve(
        y_true, probabilities
    )

    fig, ax = plt.subplots(figsize=(7, 6))

    ax.plot(recall, precision, label="Random Forest")

    ax.set_title("Precision-Recall Curve")
    ax.set_xlabel("Recall")
    ax.set_ylabel("Precision")
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1.05)
    ax.grid(True, alpha=0.3)
    ax.legend()

    fig.tight_layout()

    output_path = FIGURES_DIR / "final_precision_recall_curve.png"
    fig.savefig(output_path, dpi=300, bbox_inches="tight")
    plt.close(fig)

    print(f"Saved graph: {output_path}")


# ============================================================
# GRAPH 3: ROC CURVE
# ============================================================

def save_roc_curve(y_true, probabilities):
    false_positive_rate, true_positive_rate, _ = roc_curve(
        y_true, probabilities
    )

    auc_value = roc_auc_score(y_true, probabilities)

    fig, ax = plt.subplots(figsize=(7, 6))

    ax.plot(
        false_positive_rate,
        true_positive_rate,
        label=f"Random Forest (AUC = {auc_value:.4f})"
    )

    ax.plot([0, 1], [0, 1], linestyle="--", label="Random baseline")

    ax.set_title("ROC Curve")
    ax.set_xlabel("False Positive Rate")
    ax.set_ylabel("True Positive Rate")
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1.05)
    ax.grid(True, alpha=0.3)
    ax.legend()

    fig.tight_layout()

    output_path = FIGURES_DIR / "final_roc_curve.png"
    fig.savefig(output_path, dpi=300, bbox_inches="tight")
    plt.close(fig)

    print(f"Saved graph: {output_path}")


# ============================================================
# MAIN EVALUATION
# ============================================================

def main():
    subset0_path = DATASET_DIR / "subset0.csv"
    subset1_path = DATASET_DIR / "subset1.csv"

    # Step 1: Sample the training dataset.
    train_df = sample_across_file(
        subset0_path,
        TRAIN_SAMPLE_SIZE,
        RANDOM_STATE
    )

    X, y = prepare_data(train_df)

    # Step 2: Split into training and validation sets.
    X_train, X_val, y_train, y_val = train_test_split(
        X,
        y,
        test_size=0.20,
        random_state=RANDOM_STATE,
        stratify=y
    )

    print("\nTraining final Random Forest...")

    model = RandomForestClassifier(
        n_estimators=50,
        max_depth=20,
        random_state=RANDOM_STATE,
        n_jobs=-1,
        class_weight="balanced"
    )

    model.fit(X_train, y_train)

    # Step 3: Select threshold using validation data only.
    validation_probabilities = model.predict_proba(X_val)[:, 1]

    validation_results = []

    for threshold in THRESHOLDS:
        result = calculate_metrics(
            y_val,
            validation_probabilities,
            threshold
        )
        validation_results.append(result)

    validation_df = pd.DataFrame(validation_results)

    # Highest F1 wins; if tied, choose the higher threshold.
    best_result = validation_df.sort_values(
        by=["f1_score", "threshold"],
        ascending=[False, False]
    ).iloc[0]

    best_threshold = float(best_result["threshold"])

    print(f"\nValidation-selected threshold: {best_threshold:.2f}")

    validation_csv = BASE_DIR / "final_validation_thresholds.csv"
    validation_df.to_csv(validation_csv, index=False)

    print(f"Saved validation results: {validation_csv}")

    # Step 4: Sample the separate subset1 CSV for evaluation.
    test_df = sample_across_file(
        subset1_path,
        TEST_SAMPLE_SIZE,
        RANDOM_STATE + 200
    )

    X_test, y_test = prepare_data(test_df)

    # Ensure the test features match the training features.
    X_test = X_test.reindex(
        columns=X_train.columns,
        fill_value=0
    )

    print("\nEvaluating on the sampled Subset1 records...")

    test_probabilities = model.predict_proba(X_test)[:, 1]

    final_result = calculate_metrics(
        y_test,
        test_probabilities,
        best_threshold
    )

    final_predictions = (
        test_probabilities >= best_threshold
    ).astype(int)

    # Step 5: Print final results.
    print("\n" + "=" * 60)
    print("FINAL EVALUATION RESULTS")
    print("=" * 60)

    print(f"Test rows:       {len(y_test):,}")
    print(f"Features used:   {X_test.shape[1]}")
    print(f"Threshold:       {best_threshold:.2f}")
    print(f"Accuracy:        {final_result['accuracy']:.4f}")
    print(f"Precision:       {final_result['precision']:.4f}")
    print(f"Recall:          {final_result['recall']:.4f}")
    print(f"F1-score:        {final_result['f1_score']:.4f}")
    print(f"ROC-AUC:         {final_result['roc_auc']:.4f}")
    print(f"Average precision: {final_result['average_precision']:.4f}")

    print("\nConfusion Matrix Counts:")
    print(f"True Negatives (TN):  {final_result['TN']}")
    print(f"False Positives (FP): {final_result['FP']}")
    print(f"False Negatives (FN): {final_result['FN']}")
    print(f"True Positives (TP):  {final_result['TP']}")

    # Step 6: Save the final metrics.
    final_result["model"] = "Random Forest"
    final_result["test_dataset"] = "Subset1"
    final_result["test_rows"] = len(y_test)
    final_result["feature_count"] = X_test.shape[1]

    results_csv = BASE_DIR / "final_model_evaluation.csv"

    pd.DataFrame([final_result]).to_csv(
        results_csv,
        index=False
    )

    print(f"\nSaved final metrics: {results_csv}")

    # Step 7: Save the three research graphs.
    save_confusion_matrix(y_test, final_predictions)

    save_precision_recall_curve(
        y_test,
        test_probabilities
    )

    save_roc_curve(
        y_test,
        test_probabilities
    )

    print("\nEvaluation completed successfully.")
    print(f"Graphs folder: {FIGURES_DIR}")


if __name__ == "__main__":
    main()