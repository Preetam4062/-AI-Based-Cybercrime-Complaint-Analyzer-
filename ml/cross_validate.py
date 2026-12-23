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

print("Loading trained model...")
model = joblib.load("cybersense_model.pkl")

print("Reading Subset 3...")
df = pd.read_csv("dataset/Subset3.csv", nrows=50000)

print("Rows loaded:", len(df))
print("Columns:", len(df.columns))

# Separate target
y = df["label"]

# Remove target/leakage columns
X = df.drop(columns=["label", "category", "type"])

# Convert features to numeric
X = X.apply(pd.to_numeric, errors="coerce")

# Handle infinity and missing values
X = X.replace([np.inf, -np.inf], np.nan)
X = X.fillna(0)

print("Features:", X.shape[1])

# Make predictions
print("Running predictions...")
y_pred = model.predict(X)

# Results
accuracy = accuracy_score(y, y_pred)
precision = precision_score(y, y_pred, zero_division=0)
recall = recall_score(y, y_pred, zero_division=0)
f1 = f1_score(y, y_pred, zero_division=0)

print("\n==============================")
print("CROSS-SUBSET VALIDATION")
print("==============================")

print(f"Accuracy : {accuracy:.4f}")
print(f"Precision: {precision:.4f}")
print(f"Recall   : {recall:.4f}")
print(f"F1 Score : {f1:.4f}")

print("\nClassification Report:")
print(classification_report(y, y_pred, zero_division=0))

print("Confusion Matrix:")
print(confusion_matrix(y, y_pred))