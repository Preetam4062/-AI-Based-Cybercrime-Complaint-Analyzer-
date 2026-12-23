
import os
import numpy as np
import pandas as pd
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import f1_score, confusion_matrix

SEED = 42
CHUNK_SIZE = 200_000
TOTAL_ROWS = 8_711_901
TIMING = ["LPT", "SIT", "FPT", "STT"]
TARGETS = ["label", "category", "type"]
THRESHOLDS = [0.30, 0.40, 0.50, 0.60, 0.70]

os.makedirs("..\\research_figures", exist_ok=True)


def sample_across_file(path, wanted, seed):
    chunks = []
    fraction = min(1.0, wanted / TOTAL_ROWS)

    print(f"Sampling {path}...")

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
            f"Only {len(data)} rows sampled; needed {wanted}"
        )

    return data.sample(
        n=wanted, random_state=seed
    ).reset_index(drop=True)


def clean_data(data, features):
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

    return data.dropna(subset=["label"])


# Train on Subset0, excluding the four timing features.
train = sample_across_file(
    "dataset/subset0.csv", 100_000, SEED
)

features = [
    c for c in train.columns
    if c not in TARGETS and c not in TIMING
]

train = clean_data(train, features)
train = train[train["label"].isin([0, 1])]

X = train[features]
y = train["label"].astype(int)

X_train, X_val, y_train, y_val = train_test_split(
    X, y,
    test_size=0.20,
    random_state=SEED,
    stratify=y
)

model = RandomForestClassifier(
    n_estimators=50,
    max_depth=20,
    random_state=SEED,
    n_jobs=-1,
    class_weight="balanced"
)

print("Training model...")
model.fit(X_train, y_train)

# Choose threshold from validation data only.
val_prob = model.predict_proba(X_val)[:, 1]

threshold = max(
    THRESHOLDS,
    key=lambda t: f1_score(
        y_val, (val_prob >= t).astype(int),
        zero_division=0
    )
)

print(f"Selected validation threshold: {threshold:.2f}")

# Evaluate on Subset1.
test = sample_across_file(
    "dataset/subset1.csv", 50_000, SEED + 100
)

test = clean_data(test, features)
test = test[test["label"].isin([0, 1])].copy()
test["label"] = test["label"].astype(int)

prob = model.predict_proba(test[features])[:, 1]
test["prediction"] = (prob >= threshold).astype(int)

tn, fp, fn, tp = confusion_matrix(
    test["label"], test["prediction"], labels=[0, 1]
).ravel()

print("\nTest-set confusion matrix:")
print(f"True negatives: {tn}")
print(f"False positives: {fp}")
print(f"False negatives: {fn}")
print(f"True positives: {tp}")

# False positives are normal records incorrectly predicted as attacks.
false_positives = test[
    (test["label"] == 0) & (test["prediction"] == 1)
].copy()

print(f"\nTotal false positives: {len(false_positives)}")

if false_positives.empty:
    print("No false positives found in this sample.")
    raise SystemExit

for column in ["category", "type"]:
    counts = (
        false_positives[column]
        .value_counts(dropna=False)
        .rename_axis(column)
        .reset_index(name="false_positive_count")
    )

    counts["percentage_of_false_positives"] = (
        counts["false_positive_count"]
        / len(false_positives) * 100
    )

    counts = counts.sort_values(
        "false_positive_count", ascending=False
    )

    csv_path = f"false_positives_by_{column}.csv"
    counts.to_csv(csv_path, index=False)

    print(f"\nFalse positives by {column}:")
    print(counts.round(2).to_string(index=False))
    print(f"Saved: {csv_path}")

    # Graph: number of false positives by group.
    labels = counts[column].astype(str).tolist()
    values = counts["false_positive_count"].tolist()

    fig, ax = plt.subplots(figsize=(9, 5))
    ax.bar(labels, values)
    ax.set_title(f"False Positives by {column.capitalize()}")
    ax.set_xlabel(column.capitalize())
    ax.set_ylabel("False-positive records")
    ax.grid(axis="y", alpha=0.25)
    fig.tight_layout()

    graph_path = (
        f"..\\research_figures\\false_positives_by_{column}.png"
    )
    fig.savefig(graph_path, dpi=300, bbox_inches="tight")
    plt.close(fig)

    print(f"Graph saved: {graph_path}")

print("\nAnalysis completed.")