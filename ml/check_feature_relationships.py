
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATASET_DIR = ROOT / "ml" / "dataset"

FEATURES = ["FPT", "LPT", "STT", "SIT"]
CHUNK_SIZE = 200_000
SAMPLE_FRACTION = 0.01


def main():
    for file_index, filename in enumerate(["subset0.csv", "subset1.csv"]):
        path = DATASET_DIR / filename
        samples = []

        print(f"\n{'=' * 60}")
        print(f"FILE: {filename}")
        print("=" * 60)

        for chunk_index, chunk in enumerate(
            pd.read_csv(
                path,
                usecols=lambda c: c in FEATURES,
                chunksize=CHUNK_SIZE,
                low_memory=False,
            )
        ):
            samples.append(
                chunk.sample(
                    frac=SAMPLE_FRACTION,
                    random_state=2026 + file_index * 1000 + chunk_index,
                )
            )

        df = pd.concat(samples, ignore_index=True)
        df = df.apply(pd.to_numeric, errors="coerce")
        df = df.replace([np.inf, -np.inf], np.nan)

        print("\nPairwise feature comparisons:")
        for i, first in enumerate(FEATURES):
            for second in FEATURES[i + 1:]:
                pair = df[[first, second]].dropna()

                if pair.empty:
                    continue

                a = pair[first].to_numpy()
                b = pair[second].to_numpy()

                equal = np.isclose(a, b, rtol=1e-9, atol=1e-12)
                correlation = pair[first].corr(pair[second])

                print(f"\n{first} vs {second}")
                print(f"  Rows compared: {len(pair):,}")
                print(f"  Equal values: {equal.mean() * 100:.4f}%")
                print(f"  Correlation: {correlation:.10f}")
                print(f"  Mean absolute difference: {np.mean(np.abs(a - b)):.12g}")
                print(f"  Maximum absolute difference: {np.max(np.abs(a - b)):.12g}")

        print("\nCorrelation matrix:")
        print(df.corr().round(6).to_string())

    print("\nInspection complete. No dataset files were modified.")


if __name__ == "__main__":
    main()