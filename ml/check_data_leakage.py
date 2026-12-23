
import pandas as pd
import numpy as np

from sklearn.model_selection import train_test_split

DATASET_PATH = "dataset/Subset0.csv"
CHUNK_SIZE = 50_000
SAMPLE_FRACTION = 0.02
SAMPLE_SIZE = 100_000

print("=" * 60)
print("CyberSense - Data Leakage Diagnostics")
print("=" * 60)

# Reproduce the exact sampling procedure used for the baseline.
sampled_chunks = []

for chunk_no, chunk in enumerate(
    pd.read_csv(DATASET_PATH, chunksize=CHUNK_SIZE),
    start=1,
):
    chunk = chunk.dropna(subset=["label"])

    sampled_chunks.append(
        chunk.sample(
            frac=SAMPLE_FRACTION,
            random_state=42 + chunk_no,
        )
    )

df = pd.concat(sampled_chunks, ignore_index=True)
del sampled_chunks

df = df.sample(
    n=SAMPLE_SIZE,
    random_state=42,
).reset_index(drop=True)

y = pd.to_numeric(df["label"], errors="coerce")
valid = y.notna()

df = df.loc[valid].copy().reset_index(drop=True)
y = y.loc[valid].astype(int).reset_index(drop=True)

X = df.drop(columns=["label", "category", "type"])
X = X.apply(pd.to_numeric, errors="coerce")
X = X.replace([np.inf, -np.inf], np.nan).fillna(0)

# Same random split as the baseline.
train_idx, test_idx = train_test_split(
    np.arange(len(X)),
    test_size=0.20,
    random_state=42,
    stratify=y,
)

X_train = X.iloc[train_idx]
X_test = X.iloc[test_idx]
y_train = y.iloc[train_idx]
y_test = y.iloc[test_idx]

# Hash each complete feature row to identify exact matches.
train_hash = pd.util.hash_pandas_object(
    X_train, index=False
)
test_hash = pd.util.hash_pandas_object(
    X_test, index=False
)

train_hashes = set(train_hash.tolist())
test_hashes = set(test_hash.tolist())

overlap_hashes = train_hashes.intersection(test_hashes)

print("\n1. Exact feature-row overlap")
print(f"Training rows: {len(X_train):,}")
print(f"Testing rows: {len(X_test):,}")
print(f"Unique training feature rows: {len(train_hashes):,}")
print(f"Unique test feature rows: {len(test_hashes):,}")
print(f"Distinct matching row hashes: {len(overlap_hashes):,}")
print(
    "Test rows matching a training feature row: "
    f"{int(test_hash.isin(train_hashes).sum()):,}"
)

# Check whether identical feature rows have conflicting labels.
df_check = X.copy()
df_check["_label"] = y.to_numpy()
df_check["_hash"] = pd.util.hash_pandas_object(
    X, index=False
).to_numpy()

label_counts = df_check.groupby("_hash")["_label"].nunique()
conflicting_hashes = label_counts[label_counts > 1]

print("\n2. Identical features with different labels")
print(f"Feature groups with conflicting labels: {len(conflicting_hashes):,}")

# Report the baseline's most important features for inspection.
print("\n3. Most important features in saved baseline")

try:
    import joblib

    artifact = joblib.load("cybersense_baseline_model.pkl")
    model = artifact["model"]

    importance = pd.Series(
        model.feature_importances_,
        index=artifact["feature_names"],
    ).sort_values(ascending=False)

    print(importance.head(20).to_string())

except Exception as exc:
    print(f"Could not load baseline artifact: {exc}")

print("\nDiagnostics completed.")