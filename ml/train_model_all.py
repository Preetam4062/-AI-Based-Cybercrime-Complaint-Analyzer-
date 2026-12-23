import pandas as pd
import numpy as np
import joblib

from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix
)

# ============================================================
# SETTINGS
# ============================================================

DATASET_FILES = [
    "dataset/Subset0.csv",
    "dataset/Subset1.csv",
    "dataset/Subset2.csv",
    "dataset/Subset3.csv"
]

SAMPLE_PER_FILE = 25_000
CHUNK_SIZE = 10_000

MODEL_PATH = "cybersense_model_all.pkl"

print("=" * 70)
print("CyberSense - Multi-Subset ML Training")
print("=" * 70)

# ============================================================
# 1. READ SAMPLES FROM ALL DATASET SUBSETS
# ============================================================

print("\nReading samples from all dataset subsets...")

all_samples = []

for dataset_path in DATASET_FILES:

    print(f"\nReading: {dataset_path}")

    rows_collected = 0
    chunks = []

    for chunk in pd.read_csv(dataset_path, chunksize=CHUNK_SIZE):

        # Remove infinity values
        chunk = chunk.replace([np.inf, -np.inf], np.nan)

        # Remove completely invalid rows
        chunk = chunk.dropna()

        chunks.append(chunk)

        rows_collected += len(chunk)

        print(f"Rows collected: {rows_collected:,}")

        if rows_collected >= SAMPLE_PER_FILE:
            break

    if chunks:
        sample = pd.concat(chunks, ignore_index=True)
        sample = sample.iloc[:SAMPLE_PER_FILE]

        all_samples.append(sample)

        print(f"Sample added: {len(sample):,} rows")

# Combine all subsets
df = pd.concat(all_samples, ignore_index=True)

print("\n" + "=" * 70)
print("DATASET PREPARED")
print("=" * 70)

print("Total rows:", len(df))
print("Total columns:", len(df.columns))

# ============================================================
# 2. FEATURES AND TARGET
# ============================================================

print("\nPreparing features...")

X = df.drop(columns=["label", "category", "type"])
y = df["label"]

# Convert features to numeric
X = X.apply(pd.to_numeric, errors="coerce")

# Replace invalid values
X = X.replace([np.inf, -np.inf], np.nan)

# Fill missing values
X = X.fillna(0)

print("Number of features:", X.shape[1])

print("\nTarget distribution:")
print(y.value_counts())

# ============================================================
# 3. TRAIN / TEST SPLIT
# ============================================================

print("\nSplitting dataset...")

X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

print("Training rows:", len(X_train))
print("Testing rows:", len(X_test))

# ============================================================
# 4. TRAIN RANDOM FOREST
# ============================================================

print("\nTraining Random Forest...")
print("Please wait...")

model = RandomForestClassifier(
    n_estimators=100,
    max_depth=20,
    random_state=42,
    n_jobs=-1,
    class_weight="balanced"
)

model.fit(X_train, y_train)

print("\nTraining completed!")

# ============================================================
# 5. PREDICTION
# ============================================================

print("\nMaking predictions...")

y_pred = model.predict(X_test)

# ============================================================
# 6. EVALUATION
# ============================================================

accuracy = accuracy_score(y_test, y_pred)
precision = precision_score(y_test, y_pred, zero_division=0)
recall = recall_score(y_test, y_pred, zero_division=0)
f1 = f1_score(y_test, y_pred, zero_division=0)

print("\n" + "=" * 70)
print("CYBERSENSE MODEL RESULTS")
print("=" * 70)

print(f"Accuracy : {accuracy:.4f}")
print(f"Precision: {precision:.4f}")
print(f"Recall   : {recall:.4f}")
print(f"F1 Score : {f1:.4f}")

print("\nClassification Report:")
print(classification_report(y_test, y_pred, zero_division=0))

print("\nConfusion Matrix:")
print(confusion_matrix(y_test, y_pred))

# ============================================================
# 7. SAVE MODEL
# ============================================================

joblib.dump(model, MODEL_PATH)

print("\n" + "=" * 70)
print("MODEL SAVED SUCCESSFULLY")
print("=" * 70)

print(f"File: {MODEL_PATH}")
print("\nCyberSense multi-subset ML training finished!")