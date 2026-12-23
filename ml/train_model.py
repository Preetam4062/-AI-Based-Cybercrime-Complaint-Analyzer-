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

DATASET_PATH = "dataset/Subset0.csv"
SAMPLE_SIZE = 100_000
CHUNK_SIZE = 10_000

print("=" * 60)
print("CyberSense - ML Training")
print("=" * 60)

# ============================================================
# 1. READ DATA IN CHUNKS
# ============================================================

print("\nReading dataset in chunks...")

chunks = []
rows_collected = 0

for chunk in pd.read_csv(DATASET_PATH, chunksize=CHUNK_SIZE):

    # Remove invalid values
    chunk = chunk.replace([np.inf, -np.inf], np.nan)
    chunk = chunk.dropna()

    # Add chunk
    chunks.append(chunk)

    rows_collected += len(chunk)

    print(f"Rows collected: {rows_collected:,}")

    if rows_collected >= SAMPLE_SIZE:
        break

# Combine selected chunks
df = pd.concat(chunks, ignore_index=True)

# Keep exactly the requested sample size
df = df.iloc[:SAMPLE_SIZE]

print("\nSample prepared!")
print("Rows:", len(df))
print("Columns:", len(df.columns))

# ============================================================
# 2. FEATURES AND TARGET
# ============================================================

print("\nPreparing features...")

# label = target
# category and type are excluded to prevent target leakage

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
    n_estimators=50,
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

print("\n" + "=" * 60)
print("CYBERSENSE MODEL RESULTS")
print("=" * 60)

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

MODEL_PATH = "cybersense_model.pkl"

joblib.dump(model, MODEL_PATH)

print("\n" + "=" * 60)
print("MODEL SAVED SUCCESSFULLY")
print("=" * 60)

print(f"File: {MODEL_PATH}")
print("\nCyberSense ML training finished!")