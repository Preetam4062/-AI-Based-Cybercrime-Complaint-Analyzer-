import pandas as pd
import numpy as np
import joblib

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix
)

DATASET_PATH = "dataset/Subset1.csv"
MODEL_PATH = "cybersense_model_all.pkl"

CHUNK_SIZE = 10000
SKIP_ROWS = 100000
TEST_ROWS = 50000

print("=" * 60)
print("CyberSense - Model Validation")
print("=" * 60)

print("\nLoading saved model...")

model = joblib.load(MODEL_PATH)

print("Model loaded successfully!")

print("\nReading fresh data...")

chunks = []
rows_read = 0

for chunk in pd.read_csv(
    DATASET_PATH,
    skiprows=range(1, SKIP_ROWS + 1),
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

print("\nValidation dataset prepared!")
print("Rows:", len(df))

# Separate features and target
X = df.drop(columns=["label", "category", "type"])
y = df["label"]

# Convert features
X = X.apply(pd.to_numeric, errors="coerce")
X = X.replace([np.inf, -np.inf], np.nan)
X = X.fillna(0)

print("Features:", X.shape[1])

print("\nActual class distribution:")
print(y.value_counts())

# Predict
print("\nRunning predictions...")

y_pred = model.predict(X)

# Results
accuracy = accuracy_score(y, y_pred)
precision = precision_score(y, y_pred, zero_division=0)
recall = recall_score(y, y_pred, zero_division=0)
f1 = f1_score(y, y_pred, zero_division=0)

print("\n" + "=" * 60)
print("VALIDATION RESULTS")
print("=" * 60)

print(f"Accuracy : {accuracy:.4f}")
print(f"Precision: {precision:.4f}")
print(f"Recall   : {recall:.4f}")
print(f"F1 Score : {f1:.4f}")

print("\nClassification Report:")
print(classification_report(y, y_pred, zero_division=0))

print("\nConfusion Matrix:")
print(confusion_matrix(y, y_pred))

print("\n" + "=" * 60)
print("VALIDATION COMPLETE")
print("=" * 60)