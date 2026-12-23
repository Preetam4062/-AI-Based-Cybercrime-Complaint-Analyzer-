
from pathlib import Path
import pandas as pd

DATASET_DIR = Path("dataset")
CHUNK_SIZE = 100_000

for number in range(4):
    path = DATASET_DIR / f"subset{number}.csv"

    print(f"\n{'=' * 55}")
    print(f"Dataset: {path.name}")
    print(f"File size: {path.stat().st_size / (1024**3):.2f} GB")

    try:
        # Read only target columns, in chunks to limit memory use.
        header = pd.read_csv(path, nrows=0)
        print(f"Column count: {len(header.columns)}")
        print("First 15 columns:", list(header.columns[:15]))

        required = {"label", "category", "type"}
        if not required.issubset(set(header.columns)):
            print("WARNING: One or more expected target columns are missing.")
            print("Available target-like columns:",
                  [c for c in header.columns
                   if any(word in c.lower()
                          for word in ("label", "class", "category", "type"))])
            continue

        counts = {}
        rows_read = 0

        for chunk in pd.read_csv(
            path,
            usecols=["label", "category", "type"],
            chunksize=CHUNK_SIZE,
            low_memory=False
        ):
            rows_read += len(chunk)

            for column in ["label", "category", "type"]:
                values = chunk[column].value_counts(dropna=False)
                for value, count in values.items():
                    key = str(value)
                    counts.setdefault(column, {})
                    counts[column][key] = (
                        counts[column].get(key, 0) + int(count)
                    )

        print(f"Total rows: {rows_read:,}")
        for column, distribution in counts.items():
            print(f"\n{column} distribution:")
            for value, count in sorted(
                distribution.items(), key=lambda item: item[1], reverse=True
            ):
                print(f"  {value}: {count:,}")

    except Exception as error:
        print(f"ERROR reading {path.name}: {error}")