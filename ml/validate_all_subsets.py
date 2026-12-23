import pandas as pd
import numpy as np
import joblib

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix
)

# ============================================================
# SETTINGS
# ============================================================

MODEL_PATH = "cybersense_model_all.pkl"

DATASET_FILES = [
    "dataset/Subset1.csv",
    "dataset/Subset2.csv",
    "dataset/Subset3.csv"
]

CHUNK_SIZE = 10000
TEST_ROWS = 50000

print("=" * 70)
print("CyberSense - Multi-Subset Model Validation")
print("=" * 70)

# ============================================================
# LOAD MODEL
# ============================================================

print("\nLoading saved model...")

model = joblib.load(MODEL_PATH)

print("Model loaded successfully!")

# ============================================================
# VALIDATE EACH SUBSET
# ============================================================

for dataset_path in DATASET_FILES:

    print("\n" + "=" * 70)
    print(f"VALIDATING: {dataset_path}")
    print("=" * 70)

    chunks = []
    rows_read = 0

    for chunk in pd.read_csv(
        dataset_path,
        chunksize=CHUNK_SIZE
    ):

        chunk = chunk.replace([np.inf, -np.inf], np.nan)
        chunk = chunk.dropna()

        chunks.append(chunk)

        rows_read += len(chunk)

        print(f"Validation rows: {rows_read:,}")

        if rows_read >= TEST_ROWS:
            break

    df = pd.concat(chunks, ignore_index=True)
    df = df.iloc[:TEST_ROWS]

    print(f"\nValidation dataset: {len(df):,} rows")

    # ========================================================
    # FEATURES AND TARGET
    # ========================================================

    X = df.drop(columns=["label", "category", "type"])
    y = df["label"]

    X = X.apply(pd.to_numeric, errors="coerce")
    X = X.replace([np.inf, -np.inf], np.nan)
    X = X.fillna(0)

    print("Features:", X.shape[1])

    print("\nClass distribution:")
    print(y.value_counts())

    # ========================================================
    # PREDICTION
    # ========================================================

    print("\nRunning predictions...")

    y_pred = model.predict(X)

    # ========================================================
    # METRICS
    # ========================================================

    accuracy = accuracy_score(y, y_pred)
    precision = precision_score(y, y_pred, zero_division=0)
    recall = recall_score(y, y_pred, zero_division=0)
    f1 = f1_score(y, y_pred, zero_division=0)

    print("\nRESULTS")
    print("-" * 40)

    print(f"Accuracy : {accuracy:.4f}")
    print(f"Precision: {precision:.4f}")
    print(f"Recall   : {recall:.4f}")
    print(f"F1 Score : {f1:.4f}")

    print("\nConfusion Matrix:")
    print(confusion_matrix(y, y_pred))

print("\n" + "=" * 70)
print("ALL SUBSET VALIDATION COMPLETE")
print("=" * 70)