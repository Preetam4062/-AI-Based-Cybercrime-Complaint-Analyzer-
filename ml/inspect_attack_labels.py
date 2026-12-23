
import pandas as pd

CHUNK_SIZE = 200_000

for subset in range(4):
    path = f"dataset/subset{subset}.csv"
    counts = {
        "label": {},
        "category": {},
        "type": {},
    }

    print(f"\n{'=' * 50}")
    print(f"Subset{subset}")
    print(f"{'=' * 50}")

    for chunk in pd.read_csv(
        path,
        usecols=["label", "category", "type"],
        chunksize=CHUNK_SIZE
    ):
        for column in counts:
            values = chunk[column].value_counts(dropna=False)
            for value, count in values.items():
                counts[column][str(value)] = (
                    counts[column].get(str(value), 0) + int(count)
                )

    for column, distribution in counts.items():
        print(f"\n{column} distribution:")
        for value, count in sorted(
            distribution.items(),
            key=lambda item: item[1],
            reverse=True
        ):
            print(f"  {value}: {count:,}")