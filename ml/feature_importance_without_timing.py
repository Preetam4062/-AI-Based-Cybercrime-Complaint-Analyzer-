from pathlib import Path
import gc
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier

DATA = Path("dataset")
FILES = [DATA / f"subset{i}.csv" for i in range(3)]
ROWS_PER_FILE = 25_000
CHUNK_SIZE = 10_000
SEED = 42

TARGETS = {"label", "category", "type"}
TIMING = {"FPT", "SIT", "LPT", "STT"}
OUTPUT = Path("feature_importance_without_timing.csv")


def sample_file(path, n, seed):
    print(f"\nScanning {path} across the complete file...", flush=True)
    rng = np.random.default_rng(seed)
    sample = pd.DataFrame()
    seen = 0

    for chunk in pd.read_csv(path, chunksize=CHUNK_SIZE, low_memory=False):
        seen += len(chunk)
        chunk = chunk.loc[chunk["label"].notna()].copy()
        if chunk.empty:
            continue

        chunk["__key"] = rng.random(len(chunk))
        sample = pd.concat([sample, chunk], ignore_index=True)
        sample = sample.nsmallest(n, "__key").reset_index(drop=True)

        if seen % 500_000 < CHUNK_SIZE:
            print(f"Rows scanned: {seen:,}", flush=True)

    sample = sample.drop(columns="__key")
    if len(sample) < n:
        raise ValueError(f"Insufficient valid rows in {path}")

    return sample


def main():
    parts = [
        sample_file(path, ROWS_PER_FILE, SEED + i)
        for i, path in enumerate(FILES)
    ]
    data = pd.concat(parts, ignore_index=True)
    del parts
    gc.collect()

    y = pd.to_numeric(data["label"], errors="raise").astype(int)
    if set(y.unique()) != {0, 1}:
        raise ValueError("Expected label 0=Attack and label 1=Normal.")

    columns = [
        c for c in data.columns
        if c not in TARGETS and c not in TIMING
    ]
    X = data[columns].apply(pd.to_numeric, errors="coerce")
    X = X.replace([np.inf, -np.inf], np.nan).fillna(0).astype(np.float32)
    del data
    gc.collect()

    print(f"\nTraining rows: {len(X):,}")
    print(f"Non-timing features: {len(columns)}")
    print("Training fresh Random Forest...", flush=True)

    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=20,
        random_state=SEED,
        n_jobs=-1,
        class_weight="balanced",
    )
    model.fit(X, y)

    ranking = pd.DataFrame({
        "Feature": columns,
        "Importance": model.feature_importances_,
    }).sort_values("Importance", ascending=False)

    ranking.to_csv(OUTPUT, index=False)
    print(f"\nSaved ranking to: {OUTPUT}")
    print("\nTop 20 features (timing features excluded):")
    print(ranking.head(20).to_string(index=False))

    print(
        "\nCaution: impurity-based importance indicates how the forest uses "
        "features; it does not prove causation or real-world usefulness."
    )


if __name__ == "__main__":
    main()
