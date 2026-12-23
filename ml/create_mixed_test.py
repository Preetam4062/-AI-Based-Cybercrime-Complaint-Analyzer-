import pandas as pd
from pathlib import Path

# ---------------------------------------------------------
# CyberSense Memory-Safe Mixed Test CSV Generator
# ---------------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
DATASET_DIR = BASE_DIR / "dataset"
OUTPUT_FILE = BASE_DIR.parent / "frontend" / "mixed_test.csv"

FILES = [
    "Subset0.csv",
    "Subset1.csv",
    "Subset2.csv",
    "Subset3.csv",
]

NORMAL_PER_SUBSET = 25
ATTACK_PER_SUBSET = 3

print("=" * 60)
print("CyberSense Mixed Test CSV Generator")
print("=" * 60)

all_normal = []
all_attack = []

for filename in FILES:
    filepath = DATASET_DIR / filename

    print(f"\nReading: {filename}")

    # Read only the columns needed to identify the labels first
    labels = pd.read_csv(
        filepath,
        usecols=["label"]
    )

    normal_indices = labels.index[labels["label"] == 0][:NORMAL_PER_SUBSET]
    attack_indices = labels.index[labels["label"] == 1][:ATTACK_PER_SUBSET]

    print(f"Selected Normal rows: {len(normal_indices)}")
    print(f"Selected Attack rows: {len(attack_indices)}")

    # Read only the required rows from this subset
    selected_indices = sorted(
        list(normal_indices) + list(attack_indices)
    )

    df = pd.read_csv(
        filepath,
        skiprows=lambda x: x != 0 and (x - 1) not in selected_indices
    )

    normal_rows = df[df["label"] == 0]
    attack_rows = df[df["label"] == 1]

    all_normal.append(normal_rows)
    all_attack.append(attack_rows)

    del labels
    del df

# Combine only the tiny selected samples
normal_df = pd.concat(all_normal, ignore_index=True)
attack_df = pd.concat(all_attack, ignore_index=True)

# Combine Normal + Attack
test_df = pd.concat(
    [normal_df, attack_df],
    ignore_index=True
)

# Shuffle rows
test_df = test_df.sample(
    frac=1,
    random_state=42
).reset_index(drop=True)

# Remove target and metadata columns
columns_to_remove = ["label", "category", "type"]

test_df = test_df.drop(
    columns=[col for col in columns_to_remove if col in test_df.columns]
)

# Save
test_df.to_csv(
    OUTPUT_FILE,
    index=False
)

print("\n" + "=" * 60)
print("MIXED TEST CSV CREATED")
print("=" * 60)

print(f"Output: {OUTPUT_FILE}")
print(f"Total flows: {len(test_df)}")
print(f"Expected Normal flows: {len(normal_df)}")
print(f"Expected Attack flows: {len(attack_df)}")

print(
    f"Expected Attack Rate: "
    f"{len(attack_df) / len(test_df) * 100:.2f}%"
)

print(f"Columns in test file: {len(test_df.columns)}")

print("\n" + "=" * 60)
print("DONE")
print("=" * 60)