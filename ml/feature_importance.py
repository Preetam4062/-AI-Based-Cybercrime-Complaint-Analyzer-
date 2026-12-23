import joblib
import pandas as pd

print("Loading model...")

model = joblib.load("cybersense_model.pkl")

# Load feature names from training data
df = pd.read_csv("dataset/Subset0.csv", nrows=1000)

X = df.drop(columns=["label", "category", "type"])

# Get feature importance
importance = model.feature_importances_

result = pd.DataFrame({
    "Feature": X.columns,
    "Importance": importance
})

result = result.sort_values(
    by="Importance",
    ascending=False
)

print("\n==============================")
print("TOP 20 IMPORTANT FEATURES")
print("==============================")

print(result.head(20).to_string(index=False))
