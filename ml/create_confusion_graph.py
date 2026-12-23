
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

results = pd.read_csv("threshold_test_results.csv")
row = results.loc[
    np.isclose(results["Threshold"], 0.60)
].iloc[0]

matrix = np.array([
    [int(row["TN"]), int(row["FP"])],
    [int(row["FN"]), int(row["TP"])]
])

fig, ax = plt.subplots(figsize=(7, 5))
image = ax.imshow(matrix, cmap="Blues")
fig.colorbar(image, ax=ax, label="Number of records")

ax.set_xticks([0, 1])
ax.set_xticklabels(["Predicted Normal", "Predicted Attack"])
ax.set_yticks([0, 1])
ax.set_yticklabels(["Actual Normal", "Actual Attack"])

for i in range(2):
    for j in range(2):
        ax.text(
            j, i, f"{matrix[i, j]:,}",
            ha="center", va="center", fontsize=13
        )

ax.set_title("Confusion Matrix — Threshold 0.60")
fig.tight_layout()
fig.savefig("threshold_confusion_matrix.png", dpi=300)
plt.close(fig)

print("Confusion matrix saved successfully.")