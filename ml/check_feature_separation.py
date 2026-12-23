
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import roc_auc_score

ROOT = Path(__file__).resolve().parents[1]
DATASET_DIR = ROOT / "ml" / "dataset"

FEATURES = ["FPT", "LPT", "STT", "SIT"]
CHUNK_SIZE = 200_000
SAMPLE_FRACTION = 0.01
SEED = 2026


def inspect_file(path, seed):
    parts = []
    print(f"\nReading {path.name}...")

    for i, chunk in enumerate(
        pd.read_csv(
            path,
            usecols=lambda col: col in FEATURES + ["label"],
            chunksize=CHUNK_SIZE,
            low_memory=False,
        )
    ):
        sampled = chunk.sample(
            frac=SAMPLE_FRACTION,
            random_state=seed + i,
        )
        parts.append(sampled)

    df = pd.concat(parts, ignore_index=True)

    df["label"] = pd.to_numeric(df["label"], errors="coerce")
    df = df[df["label"].isin([0, 1])].copy()

    print(f"Sample rows: {len(df):,}")

    for feature in FEATURES:
        values = pd.to_numeric(df[feature], errors="coerce")
        valid = values.notna() & np.isfinite(values)

        x = values[valid]
        y = df.loc[valid, "label"].astype(int)

        if y.nunique() != 2:
            print(f"{feature}: insufficient valid class data")
            continue

        auc = roc_auc_score(y, x)
        separability = max(auc, 1 - auc)

        normal = x[y == 0]
        attack = x[y == 1]

        normal_max = normal.max()
        attack_min = attack.min()
        attack_max = attack.max()
        normal_min = normal.min()

        overlap = not (
            normal_max < attack_min or attack_max < normal_min
        )

        print(f"\nFeature: {feature}")
        print(f"  ROC-AUC: {auc:.6f}")
        print(f"  Separability: {separability:.6f}")
        print(f"  Normal range: {normal_min:.8g} to {normal_max:.8g}")
        print(f"  Attack range: {attack_min:.8g} to {attack_max:.8g}")
        print(f"  Ranges overlap: {overlap}")


def main():
    for filename, seed in [
        ("subset0.csv", SEED),
        ("subset1.csv", SEED + 1000),
    ]:
        path = DATASET_DIR / filename

        if not path.exists():
            raise FileNotFoundError(f"Dataset not found: {path}")

        inspect_file(path, seed)


if __name__ == "__main__":
    main()