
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
    confusion_matrix,
)

DATASET_PATH = "dataset/Subset0.csv"
SAMPLE_SIZE = 100_000
CHUNK_SIZE = 50_000
CHUNK_SAMPLE_FRACTION = 0.02
MODEL_PATH = "cybersense_baseline_model.pkl"

print("=" * 60)
print("CyberSense - Representative Baseline Training")
print("=" * 60)

# 1. Sample rows throughout the complete dataset
print("\nSampling across the full dataset...")

sampled_chunks = []
total_rows_scanned = 0

for chunk_no, chunk in enumerate(
    pd.read_csv(DATASET_PATH, chunksize=CHUNK_SIZE),
    start=1,
):
    total_rows_scanned += len(chunk)

    # A target label is required for supervised training.
    chunk = chunk.dropna(subset=["label"])

    # Sample independently from each chunk.
    part = chunk.sample(
        frac=CHUNK_SAMPLE_FRACTION,
        random_state=42 + chunk_no,
    )

    sampled_chunks.append(part)

    if chunk_no % 20 == 0:
        print(f"Rows scanned: {total_rows_scanned:,}")

df = pd.concat(sampled_chunks, ignore_index=True)
del sampled_chunks

print(f"\nTotal rows scanned: {total_rows_scanned:,}")
print(f"Rows sampled before final selection: {len(df):,}")

# 2. Select the final sample
if len(df) < SAMPLE_SIZE:
    raise ValueError(
        f"Only {len(df)} rows sampled; "
        f"at least {SAMPLE_SIZE} are required."
    )

df = df.sample(
    n=SAMPLE_SIZE,
    random_state=42,
).reset_index(drop=True)

print(f"Final sample size: {len(df):,}")

# 3. Prepare target and features
required_columns = {"label", "category", "type"}
missing_columns = required_columns - set(df.columns)

if missing_columns:
    raise ValueError(f"Missing required columns: {missing_columns}")

y = pd.to_numeric(df["label"], errors="coerce")
valid = y.notna()

df = df.loc[valid].copy()
y = y.loc[valid].astype(int)

X = df.drop(columns=["label", "category", "type"])
X = X.apply(pd.to_numeric, errors="coerce")
X = X.replace([np.inf, -np.inf], np.nan).fillna(0)

if y.nunique() != 2:
    raise ValueError(
        f"Expected two target classes, found: {y.unique()}"
    )

print(f"Number of features: {X.shape[1]}")
print("\nSample label distribution:")
print(y.value_counts().sort_index())
print("\nSample label percentages:")
print((y.value_counts(normalize=True).sort_index() * 100).round(3))

# 4. Stratified train/test split
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y,
)

print(f"\nTraining rows: {len(X_train):,}")
print(f"Testing rows: {len(X_test):,}")

# 5. Train baseline Random Forest
print("\nTraining Random Forest...")

model = RandomForestClassifier(
    n_estimators=50,
    max_depth=20,
    random_state=42,
    n_jobs=-1,
    class_weight="balanced",
)

model.fit(X_train, y_train)

# 6. Evaluate
y_pred = model.predict(X_test)

print("\n" + "=" * 60)
print("CYBERSENSE BASELINE RESULTS")
print("=" * 60)

print(f"Accuracy : {accuracy_score(y_test, y_pred):.4f}")
print(
    f"Precision: "
    f"{precision_score(y_test, y_pred, pos_label=1, zero_division=0):.4f}"
)
print(
    f"Recall   : "
    f"{recall_score(y_test, y_pred, pos_label=1, zero_division=0):.4f}"
)
print(
    f"F1 Score : "
    f"{f1_score(y_test, y_pred, pos_label=1, zero_division=0):.4f}"
)

print("\nClassification report:")
print(
    classification_report(
        y_test,
        y_pred,
        labels=[0, 1],
        target_names=["Normal", "Malicious"],
        zero_division=0,
    )
)

print("\nConfusion matrix (actual rows, predicted columns):")
print(confusion_matrix(y_test, y_pred, labels=[0, 1]))

# 7. Save a separate baseline artifact
joblib.dump(
    {
        "model": model,
        "feature_names": X.columns.tolist(),
        "target_classes": model.classes_.tolist(),
    },
    MODEL_PATH,
)

print(f"\nBaseline model saved to: {MODEL_PATH}")
print("Baseline training completed.")