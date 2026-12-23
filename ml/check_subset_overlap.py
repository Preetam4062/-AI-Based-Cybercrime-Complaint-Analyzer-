
from pathlib import Path

import pandas as pd

DATASET_DIR = Path(__file__).resolve().parent / "dataset"
CHUNK_SIZE = 100_000
SAMPLE_FRACTION = 0.001

files = sorted(
    DATASET_DIR.glob("subset*.csv"),
    key=lambda path: path.name.lower(),
)

if len(files) < 2:
    raise FileNotFoundError("At least two subset CSV files are required.")

sample_hashes = {}

print("CyberSense - Independent Cross-Subset Audit")
print("=" * 55)

for file_path in files:
    # Different deterministic seed for each file.
    seed = sum(
        (i + 1) * ord(char)
        for i, char in enumerate(file_path.name.lower())
    ) % (2**32)

    print(f"\nScanning {file_path.name}...")
    hashes = set()
    rows_scanned = 0

    for chunk in pd.read_csv(
        file_path,
        chunksize=CHUNK_SIZE,
        low_memory=True,
    ):
        rows_scanned += len(chunk)

        sampled = chunk.sample(
            frac=SAMPLE_FRACTION,
            random_state=seed,
        )

        row_hashes = pd.util.hash_pandas_object(
            sampled,
            index=False,
        )
        hashes.update(row_hashes.tolist())

    sample_hashes[file_path.name] = hashes

    print(f"Rows scanned: {rows_scanned:,}")
    print(f"Sampled unique hashes: {len(hashes):,}")

print("\nPairwise overlap among independent samples")
print("=" * 55)

names = list(sample_hashes)

for i in range(len(names)):
    for j in range(i + 1, len(names)):
        first = names[i]
        second = names[j]

        common = sample_hashes[first] & sample_hashes[second]

        print(f"{first} vs {second}: {len(common):,} matching hashes")

print("\nAudit complete.")
print("Matches indicate candidate identical rows, not proof of leakage.")
print("No matches do not prove that the complete files are independent.")