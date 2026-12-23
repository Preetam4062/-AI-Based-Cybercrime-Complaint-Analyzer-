
from pathlib import Path
from collections import Counter

import pandas as pd

# Resolve paths relative to this script, not the terminal directory.
DATASET_DIR = Path(__file__).resolve().parent / "dataset"
TARGET_COLUMNS = ["label", "category", "type"]
CHUNK_SIZE = 200_000

files = sorted(
    DATASET_DIR.glob("subset*.csv"),
    key=lambda path: path.name.lower()
)

if not files:
    raise FileNotFoundError(
        f"No subset*.csv files found in: {DATASET_DIR}"
    )

print("=" * 60)
print("CyberSense - Dataset Inspection")
print("=" * 60)
print(f"Dataset directory: {DATASET_DIR}")

for file_path in files:
    print(f"\n{'=' * 60}")
    print(f"File: {file_path.name}")
    print(f"{'=' * 60}")

    counts = {column: Counter() for column in TARGET_COLUMNS}
    missing_counts = Counter()
    total_rows = 0

    try:
        for chunk in pd.read_csv(
            file_path,
            usecols=TARGET_COLUMNS,
            chunksize=CHUNK_SIZE,
            low_memory=True,
        ):
            total_rows += len(chunk)

            for column in TARGET_COLUMNS:
                missing_counts[column] += int(
                    chunk[column].isna().sum()
                )
                counts[column].update(
                    chunk[column].dropna().astype(str)
                )

    except Exception as exc:
        print(f"ERROR processing {file_path.name}: {exc}")
        raise

    print(f"Total data rows: {total_rows:,}")

    for column in TARGET_COLUMNS:
        print(f"\n{column} distribution:")

        for value, count in counts[column].most_common(20):
            percentage = (
                100 * count / total_rows if total_rows else 0
            )
            print(f"  {value}: {count:,} ({percentage:.2f}%)")

        if missing_counts[column]:
            print(f"  Missing values: {missing_counts[column]:,}")
        else:
            print("  Missing values: 0")

print("\nDataset inspection completed.")