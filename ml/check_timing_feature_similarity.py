
import numpy as np
import pandas as pd

FILE = "dataset/subset0.csv"
FEATURES = ["LPT", "SIT", "FPT", "STT"]
CHUNK_SIZE = 200_000

count = 0
sums = np.zeros(len(FEATURES), dtype=np.float64)
sum_squares = np.zeros((len(FEATURES), len(FEATURES)), dtype=np.float64)
equal_counts = np.zeros((len(FEATURES), len(FEATURES)), dtype=np.int64)

print("Checking timing-feature similarity across Subset0...")

for chunk in pd.read_csv(
    FILE, usecols=FEATURES, chunksize=CHUNK_SIZE
):
    values = chunk.apply(pd.to_numeric, errors="coerce").to_numpy()
    valid = np.isfinite(values).all(axis=1)
    values = values[valid]

    if len(values) == 0:
        continue

    count += len(values)
    sums += values.sum(axis=0)
    sum_squares += values.T @ values

    for i in range(len(FEATURES)):
        for j in range(len(FEATURES)):
            equal_counts[i, j] += np.isclose(
                values[:, i], values[:, j],
                rtol=1e-5, atol=1e-8
            ).sum()

means = sums / count
covariance = sum_squares / count - np.outer(means, means)
std = np.sqrt(np.maximum(np.diag(covariance), 0))
denominator = np.outer(std, std)

correlation = np.divide(
    covariance, denominator,
    out=np.zeros_like(covariance),
    where=denominator > 0
)

print(f"\nRows checked: {count}")
print("\nCorrelation matrix:")
print(pd.DataFrame(
    correlation, index=FEATURES, columns=FEATURES
).round(6).to_string())

print("\nPercentage of approximately equal values:")
for i, feature_a in enumerate(FEATURES):
    for j in range(i + 1, len(FEATURES)):
        feature_b = FEATURES[j]
        percentage = 100 * equal_counts[i, j] / count
        print(f"{feature_a} vs {feature_b}: {percentage:.4f}%")

print("\nSimilarity check complete.")