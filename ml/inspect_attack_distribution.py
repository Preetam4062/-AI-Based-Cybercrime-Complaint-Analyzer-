
from pathlib import Path
import pandas as pd

DATASET_DIR = Path("dataset")
CHUNK_SIZE = 100000

for filename in ["subset0.csv", "subset1.csv"]:
    path = DATASET_DIR / filename
    counts = {
        "label": {},
        "category": {},
        "type": {},
    }

    print(f"\n{'=' * 50}")
    print(f"Inspecting {filename}")
    print("=" * 50)

    for chunk in pd.read_csv(
        path,
        usecols=["label", "category", "type"],
        chunksize=CHUNK_SIZE,
    ):
        for column in counts:
            values = chunk[column].fillna("MISSING").astype(str)
            part = values.value_counts().to_dict()

            for value, count in part.items():
                counts[column][value] = (
                    counts[column].get(value, 0) + count
                )

    for column in ["label", "category", "type"]:
        result = pd.Series(counts[column]).sort_values(
            ascending=False
        )

        print(f"\n{column.upper()} distribution:")
        print(result.to_string())

print("\nDistribution inspection complete.")