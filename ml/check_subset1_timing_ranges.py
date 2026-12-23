
import numpy as np
import pandas as pd

FILE = "dataset/subset1.csv"
FEATURES = ["LPT", "SIT", "FPT", "STT"]
COLUMNS = FEATURES + ["label"]

stats = {
    feature: {
        0: {"min": np.inf, "max": -np.inf},
        1: {"min": np.inf, "max": -np.inf},
    }
    for feature in FEATURES
}
counts = {0: 0, 1: 0}

print("Scanning the full Subset0 dataset...")

for chunk in pd.read_csv(FILE, usecols=COLUMNS, chunksize=200_000):
    labels = pd.to_numeric(chunk["label"], errors="coerce")

    for label in (0, 1):
        mask = labels == label
        counts[label] += int(mask.sum())

        for feature in FEATURES:
            values = pd.to_numeric(
                chunk.loc[mask, feature], errors="coerce"
            ).dropna()

            if not values.empty:
                stats[feature][label]["min"] = min(
                    stats[feature][label]["min"], values.min()
                )
                stats[feature][label]["max"] = max(
                    stats[feature][label]["max"], values.max()
                )

print("\nLabel counts:", counts)
print("\nFeature | Normal min | Normal max | Attack min | Attack max | Overlap")

for feature in FEATURES:
    normal = stats[feature][0]
    attack = stats[feature][1]

    overlap = not (
        normal["max"] < attack["min"]
        or attack["max"] < normal["min"]
    )

    print(
        f"{feature} | "
        f"{normal['min']:.10g} | {normal['max']:.10g} | "
        f"{attack['min']:.10g} | {attack['max']:.10g} | "
        f"{overlap}"
    )

print("\nScan complete.")
