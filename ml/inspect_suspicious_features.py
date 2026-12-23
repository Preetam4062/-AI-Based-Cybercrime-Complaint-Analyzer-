
from pathlib import Path

import numpy as np
import pandas as pd

DATASET = Path(__file__).resolve().parent / "dataset" / "subset0.csv"
CHUNK_SIZE = 100_000
SAMPLE_FRACTION = 0.01
RANDOM_STATE = 42

FEATURES = ["FPT", "LPT", "STT", "SIT"]


def main():
    samples = []

    print("Loading a 1% sample for focused inspection...")

    for i, chunk in enumerate(
        pd.read_csv(DATASET, chunksize=CHUNK_SIZE, low_memory=False)
    ):
        samples.append(
            chunk.sample(
                frac=SAMPLE_FRACTION,
                random_state=RANDOM_STATE + i,
            )
        )
        print(f"\rChunks processed: {i + 1}", end="", flush=True)

    print()
    data = pd.concat(samples, ignore_index=True)

    data["label"] = pd.to_numeric(data["label"], errors="coerce")
    data = data[data["label"].isin([0, 1])].copy()

    for feature in FEATURES:
        if feature not in data.columns:
            print(f"\n{feature}: COLUMN NOT FOUND")
            continue

        data[feature] = pd.to_numeric(data[feature], errors="coerce")
        print("\n" + "=" * 65)
        print(f"FEATURE: {feature}")
        print("=" * 65)

        for label_value, label_name in [(0, "Normal"), (1, "Attack")]:
            values = data.loc[
                data["label"] == label_value, feature
            ].replace([np.inf, -np.inf], np.nan).dropna()

            print(f"\n{label_name} (label={label_value}):")
            print(f"Valid values: {len(values):,}")

            if values.empty:
                print("No valid values.")
                continue

            print(f"Unique values: {values.nunique():,}")
            print(f"Minimum: {values.min()}")
            print(f"Maximum: {values.max()}")
            print("Quantiles:")
            print(
                values.quantile(
                    [0, 0.01, 0.10, 0.25, 0.50, 0.75, 0.90, 0.99, 1.0]
                ).to_string()
            )

        normal = data.loc[data["label"] == 0, feature].dropna()
        attack = data.loc[data["label"] == 1, feature].dropna()

        if not normal.empty and not attack.empty:
            overlap = (
                max(normal.min(), attack.min())
                <= min(normal.max(), attack.max())
            )

            print(f"\nNumeric ranges overlap: {overlap}")
            print(
                "Normal range: "
                f"{normal.min()} to {normal.max()}"
            )
            print(
                "Attack range: "
                f"{attack.min()} to {attack.max()}"
            )

    print("\nInspection completed. No dataset files were modified.")


if __name__ == "__main__":
    main()