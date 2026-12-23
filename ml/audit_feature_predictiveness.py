
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import roc_auc_score

DATASET = Path(__file__).resolve().parent / "dataset" / "subset0.csv"
CHUNK_SIZE = 100_000
SAMPLE_FRACTION = 0.01
RANDOM_STATE = 42


def main():
    if not DATASET.exists():
        raise FileNotFoundError(f"Dataset not found: {DATASET}")

    samples = []

    print("Reading a 1% sample of subset0.csv...")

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

    y = data["label"].astype(int).to_numpy()
    X = data.drop(columns=["label", "category", "type"], errors="ignore")

    results = []

    for column in X.columns:
        values = pd.to_numeric(X[column], errors="coerce")
        values = values.replace([np.inf, -np.inf], np.nan)

        valid = values.notna().to_numpy()

        if valid.sum() < 100 or np.unique(values[valid]).size < 2:
            continue

        x = values[valid].to_numpy()
        target = y[valid]

        if np.unique(target).size < 2:
            continue

        try:
            auc = roc_auc_score(target, x)
            results.append({
                "feature": column,
                "auc": auc,
                "separability": max(auc, 1 - auc),
                "unique_values": int(np.unique(x).size),
            })
        except ValueError:
            continue

    report = pd.DataFrame(results)

    if report.empty:
        print("No usable features were available for this audit.")
        return

    report = report.sort_values("separability", ascending=False)

    print("\nTop 20 single-feature results:")
    print(
        report.head(20).to_string(
            index=False,
            formatters={
                "auc": "{:.6f}".format,
                "separability": "{:.6f}".format,
            },
        )
    )

    print("\nFeatures with separability >= 0.99:")
    suspicious = report[report["separability"] >= 0.99]

    if suspicious.empty:
        print("None found at this threshold.")
    else:
        print(suspicious.to_string(index=False))

    output = Path(__file__).resolve().parent / "feature_predictiveness_audit.csv"
    report.to_csv(output, index=False)
    print(f"\nFull report saved to: {output}")
    print(
        "\nNote: high single-feature separability is a warning to investigate, "
        "not proof of leakage. Low separability does not rule out leakage "
        "caused by combinations of features."
    )


if __name__ == "__main__":
    main()