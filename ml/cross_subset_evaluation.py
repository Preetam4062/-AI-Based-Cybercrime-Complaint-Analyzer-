
import os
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
    confusion_matrix,
)

SEED = 42
CHUNK_SIZE = 200_000
TRAIN_ROWS = 100_000
TEST_ROWS = 50_000
TOTAL_ROWS_ESTIMATE = 8_711_901

TIMING = ["LPT", "SIT", "FPT", "STT"]
TARGETS = ["label", "category", "type"]
THRESHOLDS = [0.30, 0.40, 0.50, 0.60, 0.70]

os.makedirs("..\\research_figures", exist_ok=True)


def sample_across_file(path, wanted_rows, seed):
    """Sample rows throughout the entire CSV using chunked reading."""
    selected_chunks = []
    fraction = min(1.0, wanted_rows / TOTAL_ROWS_ESTIMATE)

    print(f"Reading and sampling across {path}...")

    for chunk_number, chunk in enumerate(
        pd.read_csv(path, chunksize=CHUNK_SIZE)
    ):
        part = chunk.sample(
            frac=fraction,
            random_state=seed + chunk_number
        )
        if not part.empty:
            selected_chunks.append(part)

    sampled = pd.concat(selected_chunks, ignore_index=True)

    if len(sampled) < wanted_rows:
        raise ValueError(
            f"Only {len(sampled)} rows sampled from {path}; "
            f"needed {wanted_rows}."
        )

    return sampled.sample(
        n=wanted_rows,
        random_state=seed
    ).reset_index(drop=True)


def prepare_data(data, features):
    data = data.copy()
    data[features] = data[features].apply(
        pd.to_numeric, errors="coerce"
    )
    data[features] = data[features].replace(
        [np.inf, -np.inf], np.nan
    ).fillna(0)

    data["label"] = pd.to_numeric(data["label"])
    data = data.dropna(subset=["label"])
    data = data[data["label"].isin([0, 1])]

    return data


# 1. Sample training data across all of Subset0.
train_data = sample_across_file(
    "dataset/subset0.csv", TRAIN_ROWS, SEED
)

features = [
    col for col in train_data.columns
    if col not in TARGETS and col not in TIMING
]

train_data = prepare_data(train_data, features)

X = train_data[features]
y = train_data["label"].astype(int)

X_train, X_val, y_train, y_val = train_test_split(
    X, y,
    test_size=0.20,
    random_state=SEED,
    stratify=y
)

print(f"\nFeatures used: {len(features)}")
print(f"Training rows: {len(X_train)}")
print(f"Validation rows: {len(X_val)}")

# 2. Train using Subset0 only.
model = RandomForestClassifier(
    n_estimators=50,
    max_depth=20,
    random_state=SEED,
    n_jobs=-1,
    class_weight="balanced"
)

print("\nTraining Random Forest...")
model.fit(X_train, y_train)

# 3. Select the threshold using validation data only.
val_prob = model.predict_proba(X_val)[:, 1]
threshold_rows = []

for threshold in THRESHOLDS:
    pred = (val_prob >= threshold).astype(int)
    threshold_rows.append({
        "Threshold": threshold,
        "F1": f1_score(y_val, pred, zero_division=0),
        "Precision": precision_score(
            y_val, pred, zero_division=0
        ),
        "Recall": recall_score(
            y_val, pred, zero_division=0
        ),
    })

threshold_df = pd.DataFrame(threshold_rows)
best_threshold = float(
    threshold_df.loc[threshold_df["F1"].idxmax(), "Threshold"]
)

print("\nValidation threshold results:")
print(threshold_df.round(4).to_string(index=False))
print(f"\nSelected threshold: {best_threshold:.2f}")

# 4. Test on independently sampled rows from Subsets1, 2 and 3.
results = []
matrices = []

for subset_number in [1, 2, 3]:
    path = f"dataset/subset{subset_number}.csv"

    test_data = sample_across_file(
        path, TEST_ROWS, SEED + subset_number * 100
    )

    test_data = prepare_data(test_data, features)
    X_test = test_data[features]
    y_test = test_data["label"].astype(int)

    probabilities = model.predict_proba(X_test)[:, 1]
    predictions = (probabilities >= best_threshold).astype(int)

    tn, fp, fn, tp = confusion_matrix(
        y_test, predictions, labels=[0, 1]
    ).ravel()

    result = {
        "Test subset": f"Subset{subset_number}",
        "Rows": len(y_test),
        "Threshold": best_threshold,
        "Accuracy": accuracy_score(y_test, predictions),
        "Precision": precision_score(
            y_test, predictions, zero_division=0
        ),
        "Recall": recall_score(
            y_test, predictions, zero_division=0
        ),
        "F1": f1_score(y_test, predictions, zero_division=0),
        "ROC_AUC": roc_auc_score(y_test, probabilities),
        "TN": tn,
        "FP": fp,
        "FN": fn,
        "TP": tp,
    }

    results.append(result)
    matrices.append((f"Subset{subset_number}", [[tn, fp], [fn, tp]]))

    print(f"\n{result['Test subset']} results:")
    for key, value in result.items():
        if isinstance(value, (float, np.floating)):
            print(f"{key}: {value:.4f}")
        else:
            print(f"{key}: {value}")

results_df = pd.DataFrame(results)
results_df.to_csv("cross_subset_results.csv", index=False)
threshold_df.to_csv("cross_subset_validation_thresholds.csv", index=False)

# 5. Graph: compare evaluation metrics across subsets.
fig, ax = plt.subplots(figsize=(9, 5))

x = np.arange(len(results_df))
width = 0.19

for index, metric in enumerate(
    ["Precision", "Recall", "F1", "ROC_AUC"]
):
    ax.bar(
        x + (index - 1.5) * width,
        results_df[metric],
        width,
        label=metric
    )

ax.set_xticks(x)
ax.set_xticklabels(results_df["Test subset"])
ax.set_ylim(0, 1.05)
ax.set_ylabel("Score")
ax.set_title("Cross-Subset Evaluation — 99 Non-Timing Features")
ax.legend()
ax.grid(axis="y", alpha=0.25)
fig.tight_layout()
fig.savefig(
    "..\\research_figures\\cross_subset_metrics.png",
    dpi=300
)
plt.close(fig)

# 6. Graph: confusion matrix for each test subset.
fig, axes = plt.subplots(1, 3, figsize=(13, 4))

for ax, (name, matrix) in zip(axes, matrices):
    matrix = np.asarray(matrix)
    im = ax.imshow(matrix, cmap="Blues")
    ax.set_title(name)
    ax.set_xticks([0, 1])
    ax.set_xticklabels(["Normal", "Attack"], rotation=25)
    ax.set_yticks([0, 1])
    ax.set_yticklabels(["Normal", "Attack"])
    ax.set_xlabel("Predicted")
    ax.set_ylabel("Actual")

    for row in range(2):
        for col in range(2):
            ax.text(
                col, row, f"{matrix[row, col]:,}",
                ha="center", va="center", fontsize=10
            )

fig.colorbar(im, ax=axes, shrink=0.8, label="Records")
fig.suptitle(
    f"Cross-Subset Confusion Matrices "
    f"(Threshold {best_threshold:.2f})"
)
fig.tight_layout()
fig.savefig(
    "..\\research_figures\\cross_subset_confusion_matrices.png",
    dpi=300
)
plt.close(fig)

print("\n=== FINAL CROSS-SUBSET COMPARISON ===")
print(results_df.round(4).to_string(index=False))
print("\nSaved results: cross_subset_results.csv")
print("Saved graphs in ../research_figures/:")
print("- cross_subset_metrics.png")
print("- cross_subset_confusion_matrices.png")