
import os
import numpy as np
import pandas as pd
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from sklearn.base import clone
from sklearn.ensemble import RandomForestClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
)

SEED = 42
CHUNK_SIZE = 200_000
TOTAL_ROWS = 8_711_901
TIMING = ["LPT", "SIT", "FPT", "STT"]
TARGETS = ["label", "category", "type"]
THRESHOLDS = [0.30, 0.40, 0.50, 0.60, 0.70]

os.makedirs("..\\research_figures", exist_ok=True)


def sample_across_file(path, wanted, seed):
    """Sample across the complete CSV without loading it all at once."""
    chunks = []
    fraction = min(1.0, wanted / TOTAL_ROWS)

    print(f"Sampling across {path}...")

    for i, chunk in enumerate(
        pd.read_csv(path, chunksize=CHUNK_SIZE)
    ):
        part = chunk.sample(
            frac=fraction,
            random_state=seed + i
        )
        if not part.empty:
            chunks.append(part)

    data = pd.concat(chunks, ignore_index=True)

    if len(data) < wanted:
        raise ValueError(
            f"Only {len(data)} rows sampled; wanted {wanted}"
        )

    return data.sample(
        n=wanted, random_state=seed
    ).reset_index(drop=True)


def prepare_data(data, features):
    data = data.copy()

    data[features] = data[features].apply(
        pd.to_numeric, errors="coerce"
    )
    data[features] = data[features].replace(
        [np.inf, -np.inf], np.nan
    ).fillna(0)

    data["label"] = pd.to_numeric(
        data["label"], errors="coerce"
    )
    data = data.dropna(subset=["label"])
    data = data[data["label"].isin([0, 1])]

    return data


# 1. Prepare training data from Subset0.
train_data = sample_across_file(
    "dataset/subset0.csv", 100_000, SEED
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

# 2. Prepare one independent test sample from Subset1.
test_data = sample_across_file(
    "dataset/subset1.csv", 50_000, SEED + 100
)
test_data = prepare_data(test_data, features)

X_test = test_data[features]
y_test = test_data["label"].astype(int)

print(f"\nFeatures: {len(features)}")
print(f"Training rows: {len(X_train)}")
print(f"Validation rows: {len(X_val)}")
print(f"Test rows: {len(X_test)}")
print(f"Test attack records: {int(y_test.sum())}")

# 3. Define the three models.
models = {
    "Random Forest": RandomForestClassifier(
        n_estimators=50,
        max_depth=20,
        random_state=SEED,
        n_jobs=-1,
        class_weight="balanced"
    ),
    "Decision Tree": DecisionTreeClassifier(
        max_depth=20,
        random_state=SEED,
        class_weight="balanced"
    ),
    "Logistic Regression": make_pipeline(
        StandardScaler(),
        LogisticRegression(
            max_iter=1000,
            class_weight="balanced",
            random_state=SEED
        )
    ),
}

results = []
confusion_matrices = []
roc_curves = []

# 4. Train each model and choose its threshold on validation data.
for name, model in models.items():
    print(f"\n{'=' * 55}")
    print(f"Training {name}...")
    print(f"{'=' * 55}")

    model.fit(X_train, y_train)

    val_prob = model.predict_proba(X_val)[:, 1]

    threshold_scores = []
    for threshold in THRESHOLDS:
        val_pred = (val_prob >= threshold).astype(int)
        threshold_scores.append(
            (
                f1_score(y_val, val_pred, zero_division=0),
                threshold
            )
        )

    # Highest validation F1; if tied, prefer the higher threshold.
    best_f1, best_threshold = max(
        threshold_scores,
        key=lambda item: (item[0], item[1])
    )

    # Evaluate exactly once on the held-out test sample.
    test_prob = model.predict_proba(X_test)[:, 1]
    test_pred = (test_prob >= best_threshold).astype(int)

    tn, fp, fn, tp = confusion_matrix(
        y_test, test_pred, labels=[0, 1]
    ).ravel()

    result = {
        "Model": name,
        "Threshold": best_threshold,
        "Accuracy": accuracy_score(y_test, test_pred),
        "Precision": precision_score(
            y_test, test_pred, zero_division=0
        ),
        "Recall": recall_score(
            y_test, test_pred, zero_division=0
        ),
        "F1": f1_score(
            y_test, test_pred, zero_division=0
        ),
        "ROC_AUC": roc_auc_score(y_test, test_prob),
        "Average_Precision": average_precision_score(
            y_test, test_prob
        ),
        "TN": tn,
        "FP": fp,
        "FN": fn,
        "TP": tp,
        "Validation_F1": best_f1,
    }

    results.append(result)
    confusion_matrices.append(
        (name, np.array([[tn, fp], [fn, tp]]))
    )

    # Save ROC curve data for plotting.
    from sklearn.metrics import roc_curve
    fpr, tpr, _ = roc_curve(y_test, test_prob)
    roc_curves.append((name, fpr, tpr, result["ROC_AUC"]))

    print(f"Validation-selected threshold: {best_threshold:.2f}")
    print(f"Test accuracy:  {result['Accuracy']:.4f}")
    print(f"Test precision: {result['Precision']:.4f}")
    print(f"Test recall:    {result['Recall']:.4f}")
    print(f"Test F1:        {result['F1']:.4f}")
    print(f"Test ROC-AUC:   {result['ROC_AUC']:.4f}")
    print(f"False positives: {fp}")
    print(f"Missed attacks:  {fn}")

# 5. Save complete comparison results.
results_df = pd.DataFrame(results)
results_df.to_csv("model_comparison_results.csv", index=False)

print("\n=== FINAL MODEL COMPARISON ===")
print(results_df.round(4).to_string(index=False))

# 6. Graph: compare key model metrics.
metrics = ["Precision", "Recall", "F1", "ROC_AUC"]
x = np.arange(len(metrics))
width = 0.24

fig, ax = plt.subplots(figsize=(10, 6))

for i, row in results_df.iterrows():
    values = [row[m] for m in metrics]
    ax.bar(
        x + (i - 1) * width,
        values,
        width,
        label=row["Model"]
    )

ax.set_xticks(x)
ax.set_xticklabels(metrics)
ax.set_ylim(0, 1.05)
ax.set_ylabel("Score")
ax.set_title("Model Comparison — 99 Non-Timing Features")
ax.legend()
ax.grid(axis="y", alpha=0.25)
fig.tight_layout()
fig.savefig(
    "..\\research_figures\\model_comparison_metrics.png",
    dpi=300
)
plt.close(fig)

# 7. Graph: ROC curves.
fig, ax = plt.subplots(figsize=(7, 6))

for name, fpr, tpr, auc_value in roc_curves:
    ax.plot(
        fpr, tpr,
        label=f"{name} (AUC={auc_value:.3f})"
    )

ax.plot([0, 1], [0, 1], linestyle="--", label="Random baseline")
ax.set_xlabel("False Positive Rate")
ax.set_ylabel("True Positive Rate")
ax.set_title("ROC Curves — Independent Subset1 Test Sample")
ax.legend()
ax.grid(alpha=0.25)
fig.tight_layout()
fig.savefig(
    "..\\research_figures\\model_comparison_roc.png",
    dpi=300
)
plt.close(fig)

# 8. Graph: confusion matrices.
fig, axes = plt.subplots(1, 3, figsize=(13, 4))

for ax, (name, matrix) in zip(axes, confusion_matrices):
    ax.imshow(matrix, cmap="Blues")
    ax.set_title(name)
    ax.set_xticks([0, 1])
    ax.set_xticklabels(["Normal", "Attack"], rotation=20)
    ax.set_yticks([0, 1])
    ax.set_yticklabels(["Normal", "Attack"])
    ax.set_xlabel("Predicted")
    ax.set_ylabel("Actual")

    for r in range(2):
        for c in range(2):
            ax.text(
                c, r, f"{matrix[r, c]:,}",
                ha="center", va="center"
            )

fig.suptitle("Model Confusion Matrices")
fig.tight_layout()
fig.savefig(
    "..\\research_figures\\model_comparison_confusion_matrices.png",
    dpi=300
)
plt.close(fig)

print("\nSaved results: model_comparison_results.csv")
print("Saved graphs in ../research_figures/:")
print("- model_comparison_metrics.png")
print("- model_comparison_roc.png")
print("- model_comparison_confusion_matrices.png")
print("\nModel comparison completed.")