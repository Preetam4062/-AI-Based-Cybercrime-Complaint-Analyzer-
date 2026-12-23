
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
TRAIN_ROWS = 100_000
TEST_ROWS = 50_000
TIMING = ["LPT", "SIT", "FPT", "STT"]
TARGETS = ["label", "category", "type"]
THRESHOLDS = [0.30, 0.40, 0.50, 0.60, 0.70]

os.makedirs("..\\research_figures", exist_ok=True)


def sample_across_file(path, wanted, seed):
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
            f"Not enough sampled rows: {len(data)}"
        )

    return data.sample(
        n=wanted, random_state=seed
    ).reset_index(drop=True)


def clean_features(data, features):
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


# Train on Subset0 without the four timing features.
train = sample_across_file(
    "dataset/subset0.csv", TRAIN_ROWS, SEED
)

features = [
    c for c in train.columns
    if c not in TARGETS and c not in TIMING
]

train = clean_features(train, features)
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

val_prob = model.predict_proba(X_val)[:, 1]

threshold = max(
    THRESHOLDS,
    key=lambda t: f1_score(
        y_val, (val_prob >= t).astype(int),
        zero_division=0
    )
)

print(f"Validation-selected threshold: {threshold:.2f}")

# Evaluate on Subset1 and retain attack type/category labels.
test = sample_across_file(
    "dataset/subset1.csv", TEST_ROWS, SEED + 100
)

test = clean_features(test, features)
test = test[test["label"].isin([0, 1])].copy()

probabilities = model.predict_proba(test[features])[:, 1]
test["prediction"] = (probabilities >= threshold).astype(int)
test["label"] = test["label"].astype(int)

attack_rows = test[test["label"] == 1].copy()

if attack_rows.empty:
    raise ValueError("No attack records found in test sample.")

for column in ["category", "type"]:
    if column not in attack_rows.columns:
        print(f"Missing column: {column}")
        continue

    summary = (
        attack_rows.groupby(column, dropna=False)
        .agg(
            attack_records=("label", "size"),
            detected_attacks=("prediction", "sum")
        )
        .reset_index()
    )

    summary["recall"] = (
        summary["detected_attacks"]
        / summary["attack_records"]
    )

    summary = summary.sort_values("recall")
    output_csv = f"attack_recall_by_{column}.csv"
    summary.to_csv(output_csv, index=False)

    print(f"\nAttack recall by {column}:")
    print(summary.round(4).to_string(index=False))
    print(f"Saved: {output_csv}")

    # Plot recall by attack group.
    labels = summary[column].astype(str).tolist()
    values = summary["recall"].tolist()
    counts = summary["attack_records"].tolist()

    fig_width = max(8, len(labels) * 0.65)
    fig, ax = plt.subplots(figsize=(fig_width, 5))

    ax.bar(range(len(labels)), values)
    ax.set_xticks(range(len(labels)))
    ax.set_xticklabels(labels, rotation=45, ha="right")
    ax.set_ylim(0, 1.05)
    ax.set_ylabel("Attack recall")
    ax.set_xlabel(column.capitalize())
    ax.set_title(f"Attack Detection Recall by {column.capitalize()}")
    ax.grid(axis="y", alpha=0.25)

    for i, count in enumerate(counts):
        ax.text(
            i, values[i] + 0.015, f"n={count}",
            ha="center", va="bottom", fontsize=8,
            rotation=90 if len(labels) > 10 else 0
        )

    fig.tight_layout()
    output_png = (
        f"..\\research_figures\\attack_recall_by_{column}.png"
    )
    fig.savefig(output_png, dpi=300, bbox_inches="tight")
    plt.close(fig)

    print(f"Graph saved: {output_png}")

print("\nAttack-type analysis completed.")