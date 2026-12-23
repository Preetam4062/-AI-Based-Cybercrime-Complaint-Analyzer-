
import os
import numpy as np
import pandas as pd
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import f1_score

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
            frac=fraction, random_state=seed + i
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
    X, y, test_size=0.20,
    random_state=SEED, stratify=y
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

# Select threshold using validation data only.
val_prob = model.predict_proba(X_val)[:, 1]
threshold = max(
    THRESHOLDS,
    key=lambda t: f1_score(
        y_val, (val_prob >= t).astype(int),
        zero_division=0
    )
)

print(f"Selected threshold: {threshold:.2f}")

# Evaluate the same independent subset sample as before.
test = sample_across_file(
    "dataset/subset1.csv", 50_000, SEED + 100
)

test = clean_data(test, features)
test = test[test["label"].isin([0, 1])].copy()
test["label"] = test["label"].astype(int)
test["prediction"] = (
    model.predict_proba(test[features])[:, 1] >= threshold
).astype(int)

# Examine all normal records, not just false positives.
normal = test[test["label"] == 0].copy()
normal["false_positive"] = (
    normal["prediction"] == 1
).astype(int)

for column in ["category", "type"]:
    summary = (
        normal.groupby(column, dropna=False)
        .agg(
            normal_records=("label", "size"),
            false_positives=("false_positive", "sum")
        )
        .reset_index()
    )

    summary["false_positive_rate_pct"] = (
        100 * summary["false_positives"]
        / summary["normal_records"]
    )

    total_fp = int(normal["false_positive"].sum())
    summary["share_of_all_false_positives_pct"] = (
        100 * summary["false_positives"] / total_fp
        if total_fp else 0
    )

    summary = summary.sort_values(
        "false_positive_rate_pct", ascending=False
    )

    csv_path = f"false_positive_rates_by_{column}.csv"
    summary.to_csv(csv_path, index=False)

    print(f"\nFalse-positive rates by {column}:")
    print(summary.round(3).to_string(index=False))
    print(f"Saved: {csv_path}")

    # Graph actual false-positive rates by group.
    plot_data = summary.sort_values(
        "false_positive_rate_pct", ascending=True
    )

    fig, ax = plt.subplots(figsize=(9, 5))
    ax.barh(
        plot_data[column].astype(str),
        plot_data["false_positive_rate_pct"]
    )
    ax.set_xlabel("False-positive rate among normal records (%)")
    ax.set_ylabel(column.capitalize())
    ax.set_title(f"False-Positive Rate by {column.capitalize()}")
    ax.grid(axis="x", alpha=0.25)
    fig.tight_layout()

    graph_path = (
        f"..\\research_figures\\false_positive_rates_by_{column}.png"
    )
    fig.savefig(graph_path, dpi=300, bbox_inches="tight")
    plt.close(fig)

    print(f"Graph saved: {graph_path}")

print("\nFalse-positive rate analysis completed.")