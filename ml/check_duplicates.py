import pandas as pd
import hashlib

print("Checking duplicate rows between Subset 0 and Subset 1...")

# Read a manageable sample
df0 = pd.read_csv("dataset/Subset0.csv", nrows=100000)
df1 = pd.read_csv("dataset/Subset1.csv", nrows=50000)

# Remove target columns
df0 = df0.drop(columns=["label", "category", "type"])
df1 = df1.drop(columns=["label", "category", "type"])

# Convert rows into strings
hash0 = set(
    pd.util.hash_pandas_object(df0, index=False)
)

hash1 = set(
    pd.util.hash_pandas_object(df1, index=False)
)

duplicates = hash0.intersection(hash1)

print("\n==============================")
print("DUPLICATE CHECK")
print("==============================")

print("Subset 0 rows checked:", len(df0))
print("Subset 1 rows checked:", len(df1))
print("Matching rows:", len(duplicates))

if len(duplicates) == 0:
    print("No exact duplicate rows found in the checked samples.")
else:
    print("Duplicate/same feature rows were found.")