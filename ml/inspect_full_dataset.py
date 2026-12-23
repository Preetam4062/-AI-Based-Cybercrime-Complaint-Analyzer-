
import pandas as pd

DATASET_PATH = "dataset/Subset0.csv"
CHUNK_SIZE = 100_000

total_rows = 0
label_counts = {}
chunk_number = 0

print("=" * 60)
print("CyberSense - Full Dataset Target Inspection")
print("=" * 60)

for chunk in pd.read_csv(
    DATASET_PATH,
    usecols=["label", "category", "type"],
    chunksize=CHUNK_SIZE
):
    chunk_number += 1
    total_rows += len(chunk)

    counts = chunk["label"].value_counts(dropna=False)

    for label, count in counts.items():
        label_counts[label] = (
            label_counts.get(label, 0) + int(count)
        )

    print(f"Scanned rows: {total_rows:,}")

print("\n" + "=" * 60)
print("FULL DATASET SUMMARY")
print("=" * 60)

print(f"Total rows: {total_rows:,}")
print(f"Chunks scanned: {chunk_number}")

print("\nLabel distribution:")
for label, count in sorted(label_counts.items(), key=lambda x: str(x[0])):
    percentage = count / total_rows * 100 if total_rows else 0
    print(f"Label {label}: {count:,} ({percentage:.3f}%)")

print("\nInspection completed.")